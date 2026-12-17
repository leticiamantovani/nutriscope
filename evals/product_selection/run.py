"""Offline eval for product selection (user text -> Open Food Facts product), on LangSmith.

Syncs `dataset.jsonl` to a LangSmith dataset, runs the production selection
node on recorded Open Food Facts searches, and scores each pick as a
LangSmith experiment.

    python -m evals.product_selection.run              # rules only, gold extractions
    python -m evals.product_selection.run --llm        # real Gemini extraction and fallback
    python -m evals.product_selection.run --case miojo -v
    python -m evals.product_selection.run --refresh    # re-record Open Food Facts searches
"""

import argparse
import asyncio
import json
import os
import sys
from pathlib import Path

# Importing the target loads app/.env, which holds the LangSmith key too.
from evals.product_selection.target import FIXTURES, Fixtures, make_target  # isort: skip
from app.config.settings import LLM_MODEL
from evals.product_selection.evaluators import EVALUATORS
from langsmith import Client, aevaluate
from langsmith.schemas import Example

DATASET = Path(__file__).parent / "dataset.jsonl"
DATASET_NAME = "nutriscope-product-selection"


def load_cases() -> list[dict]:
    return [json.loads(line) for line in DATASET.read_text().splitlines() if line.strip()]


def to_example(case: dict) -> dict:
    return {
        "inputs": {"question": case["question"], "extraction": case["extraction"]},
        "outputs": {"expect": case["expect"]},
        "metadata": {
            "case_id": case["id"],
            "lang": case.get("lang", "any"),
            "notes": case.get("notes", ""),
        },
    }


def sync_dataset(client: Client, cases: list[dict]) -> None:
    """Make the LangSmith dataset match `dataset.jsonl`, keyed by case id."""
    if client.has_dataset(dataset_name=DATASET_NAME):
        dataset = client.read_dataset(dataset_name=DATASET_NAME)
    else:
        dataset = client.create_dataset(
            DATASET_NAME,
            description="User text -> expected Open Food Facts product. Source: evals/product_selection/dataset.jsonl",
        )

    existing = {
        (example.metadata or {}).get("case_id"): example
        for example in client.list_examples(dataset_id=dataset.id)
    }
    wanted = {case["id"]: to_example(case) for case in cases}

    new = [example for case_id, example in wanted.items() if case_id not in existing]
    changed = [
        {"id": existing[case_id].id, **example}
        for case_id, example in wanted.items()
        if case_id in existing and _differs(existing[case_id], example)
    ]
    removed = [example.id for case_id, example in existing.items() if case_id not in wanted]

    if new:
        client.create_examples(dataset_id=dataset.id, examples=new)
    if changed:
        client.update_examples(dataset_id=dataset.id, updates=changed)
    if removed:
        client.delete_examples(removed)
    print(
        f"Dataset {DATASET_NAME}: {len(new)} added, {len(changed)} updated, "
        f"{len(removed)} removed, {len(wanted)} total"
    )


def _differs(current: Example, wanted: dict) -> bool:
    metadata = current.metadata or {}
    return (
        current.inputs != wanted["inputs"]
        or current.outputs != wanted["outputs"]
        or any(metadata.get(key) != value for key, value in wanted["metadata"].items())
    )


def report(rows: list[dict], verbose: bool) -> None:
    rows = sorted(rows, key=lambda row: row["case_id"])
    for row in rows:
        out, feedback = row["outputs"], row["feedback"]
        status = {1: "PASS", 0: "FAIL", None: "DEFERRED"}[feedback["correct_product"][0]]
        picked = out["picked"]
        label = (
            f"{' / '.join(picked['names'])} ({picked['brands'] or 'no brand'}) [{picked['code']}]"
            if picked
            else "-"
        )
        print(f"{status:8} {out['decision']:9} {row['case_id']:20} {label}")
        if comment := feedback["correct_product"][1]:
            print(f"{'':39}- {comment}")
        if feedback["correct_in_contenders"][0] is not None:
            reachable = "yes" if feedback["correct_in_contenders"][0] else "NO"
            print(f"{'':39}- LLM was asked; correct product among its options: {reachable}")
        if verbose:
            print(f"{'':39}query: {out['search_query']!r}  extraction: {out['extraction']}")
            names = {c["code"]: c for c in out["candidates"]}
            for item in out["ranking"]:
                candidate = names[item["code"]]
                flag = "*" if item["complete"] else " "
                print(
                    f"{'':39}{item['score']:5.2f}{flag} "
                    f"{' / '.join(candidate['names'])} ({candidate['brands']})"
                )

    print()
    for key in [evaluator.__name__ for evaluator in EVALUATORS]:
        scores = [row["feedback"][key][0] for row in rows if row["feedback"][key][0] is not None]
        mean = f"{sum(scores) / len(scores):.0%} ({sum(scores)}/{len(scores)})" if scores else "-"
        print(f"{key:24} {mean}")

    print("\ncorrect_product by language:")
    for lang in sorted({row["lang"] for row in rows}):
        scores = [
            row["feedback"]["correct_product"][0]
            for row in rows
            if row["lang"] == lang and row["feedback"]["correct_product"][0] is not None
        ]
        mean = f"{sum(scores) / len(scores):.0%} ({sum(scores)}/{len(scores)})" if scores else "-"
        print(f"  {lang:6} {mean}")
    deferred = sum(row["outputs"]["decision"] == "deferred" for row in rows)
    if deferred:
        print(f"{deferred} case(s) deferred to the LLM; run with --llm to score them.")


async def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--llm", action="store_true", help="use Gemini for extraction and the fallback")
    parser.add_argument("--refresh", action="store_true", help="re-record Open Food Facts searches")
    parser.add_argument("--case", action="append", help="run only this case id (repeatable)")
    parser.add_argument("-v", "--verbose", action="store_true", help="show query, extraction and ranking")
    args = parser.parse_args()

    if not os.getenv("LANGSMITH_API_KEY"):
        print("LANGSMITH_API_KEY is not set. Add it to app/.env.")
        return 2

    client = Client()
    sync_dataset(client, load_cases())
    data = list(client.list_examples(dataset_name=DATASET_NAME))
    if args.case:
        data = [e for e in data if (e.metadata or {}).get("case_id") in args.case]

    fixtures = Fixtures(refresh=args.refresh)
    mode = "llm" if args.llm else "rules"
    results = await aevaluate(
        make_target(fixtures, use_llm=args.llm),
        data=data,
        evaluators=EVALUATORS,
        experiment_prefix=f"product-selection-{mode}",
        metadata={"mode": mode, "llm_model": LLM_MODEL if args.llm else None},
        description=(
            "Gemini extraction and fallback" if args.llm else "Gold extractions, scorer only"
        ),
        max_concurrency=4 if args.llm else 1,
        client=client,
    )

    rows = []
    async for row in results:
        metadata = row["example"].metadata or {}
        rows.append(
            {
                "case_id": metadata.get("case_id"),
                "lang": metadata.get("lang", "any"),
                "outputs": row["run"].outputs or {},
                "feedback": {
                    result.key: (result.score, result.comment)
                    for result in row["evaluation_results"].get("results", [])
                },
            }
        )
    report(rows, args.verbose)
    if fixtures.recorded:
        print(f"Recorded {len(fixtures.recorded)} Open Food Facts searches into {FIXTURES.name}/")
    return 1 if any(row["feedback"]["correct_product"][0] == 0 for row in rows) else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
