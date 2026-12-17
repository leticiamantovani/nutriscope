"""Product selection as an eval target, on recorded Open Food Facts searches."""

import asyncio
import json
import re
import unicodedata
from datetime import date
from pathlib import Path
from unittest.mock import patch

from app.clients.open_food_facts import ProductNotFoundError, is_barcode, search_products
from app.models.api.ingredients import ProductExtraction
from app.workflows.product_analysis import nodes
from app.workflows.product_analysis.matching import rank_candidates
from app.workflows.product_analysis.state import RAGState

FIXTURES = Path(__file__).parent / "fixtures"
# Open Food Facts allows about 10 searches a minute.
RECORD_PAUSE_SECONDS = 6.0


class Deferred(Exception):
    """Rules-only mode: the node asked the LLM to choose among these contenders."""

    def __init__(self, contenders: list[dict]) -> None:
        super().__init__()
        self.contenders = contenders


class Fixtures:
    """Open Food Facts searches recorded to disk, fetched live only when missing."""

    def __init__(self, refresh: bool) -> None:
        self.refresh = refresh
        self.recorded: list[str] = []
        self._memory: dict[str, list[dict]] = {}
        self._lock = asyncio.Lock()

    async def candidates(self, query: str) -> list[dict]:
        async with self._lock:
            if query not in self._memory:
                self._memory[query] = await self._load(query)
            return self._memory[query]

    async def search(self, query: str) -> list[dict]:
        """Drop-in for `search_products`."""
        candidates = await self.candidates(query)
        if not candidates:
            raise ProductNotFoundError
        return candidates

    async def _load(self, query: str) -> list[dict]:
        path = FIXTURES / f"{slug(query)}.json"
        if path.exists() and not self.refresh:
            return json.loads(path.read_text())["candidates"]

        if self.recorded:
            await asyncio.sleep(RECORD_PAUSE_SECONDS)
        try:
            candidates = await search_products(query)
        except ProductNotFoundError:
            candidates = []
        FIXTURES.mkdir(exist_ok=True)
        record = {
            "query": query,
            "recorded_on": date.today().isoformat(),
            "candidates": candidates,
        }
        path.write_text(json.dumps(record, ensure_ascii=False, indent=1) + "\n")
        self.recorded.append(query)
        return candidates


def make_target(fixtures: Fixtures, use_llm: bool):
    """Eval target: dataset inputs in, the selection decision out.

    Runs the production `get_ingredients_info_node`. Without `use_llm` the
    extraction comes from the dataset, and a call to the LLM fallback is
    recorded as `deferred` instead of being made.
    """
    real_select = nodes._select_product

    async def select_product(inputs: dict) -> dict:
        state = RAGState(
            question=inputs["question"],
            search_query="",
            extraction=None,
            answer="",
            product=None,
            ingredients=[],
        )
        try:
            if use_llm:
                state.update(await nodes.structure_output_node(state))  # type: ignore[typeddict-item]
            else:
                state.update(_gold_extraction(inputs))  # type: ignore[typeddict-item]
        except ProductNotFoundError:
            return _outputs("not_found")

        extraction = state["extraction"]
        llm_calls: list[list[dict]] = []

        async def select(question: str, search_query: str, contenders: list[dict]) -> dict:
            llm_calls.append(contenders)
            if not use_llm:
                raise Deferred(contenders)
            return await real_select(question, search_query, contenders)

        picked = None
        with (
            patch.object(nodes, "search_products", fixtures.search),
            patch.object(nodes, "_select_product", select),
        ):
            try:
                picked = (await nodes.get_ingredients_info_node(state))["product"]
                if is_barcode(state["search_query"]):
                    decision = "barcode"
                else:
                    decision = "llm" if llm_calls else "rule"
            except Deferred:
                decision = "deferred"
            except ProductNotFoundError:
                decision = "not_found"

        candidates = await fixtures.candidates(state["search_query"])
        ranking = rank_candidates(extraction, candidates)[:5] if extraction else []
        return _outputs(
            decision,
            search_query=state["search_query"],
            extraction=extraction.model_dump() if extraction else None,
            picked=brief(picked) if picked else None,
            candidates=[brief(item) for item in candidates],
            contenders=[item["code"] for item in llm_calls[0]] if llm_calls else None,
            ranking=[
                {"code": m.product["code"], "score": round(m.score, 2), "complete": m.complete}
                for m in ranking
            ],
        )

    return select_product


def _gold_extraction(inputs: dict) -> dict:
    """What `structure_output_node` returns, from the dataset instead of Gemini."""
    question = inputs["question"].strip()
    if is_barcode(question):
        return {"search_query": question}
    extraction = ProductExtraction.model_validate(inputs["extraction"])
    search_query = nodes._search_query_from_extraction(extraction)
    if not search_query:
        raise ProductNotFoundError
    return {"search_query": search_query, "extraction": extraction}


def _outputs(decision: str, **fields) -> dict:
    return {
        "decision": decision,
        "search_query": "",
        "extraction": None,
        "picked": None,
        "candidates": [],
        "contenders": None,
        "ranking": [],
        **fields,
    }


def brief(product: dict) -> dict:
    """What evaluators need from a product; ingredient lists stay out of the run."""
    return {
        "code": product.get("code"),
        "names": product.get("names") or [product.get("name")],
        "brands": product.get("brands"),
        "labels_tags": product.get("labels_tags") or [],
        "categories_tags": product.get("categories_tags") or [],
    }


def fold(text: str) -> str:
    return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().casefold()


def slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", fold(text)).strip("-") or "empty"
