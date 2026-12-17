from app.clients.llm import get_model, message_text
from app.clients.open_food_facts import (
    ProductNotFoundError,
    is_barcode,
    search_products,
)
from app.config.settings import LLM_MODEL
from app.models.api.ingredients import (
    IngredientClassification,
    ProductExtraction,
    ProductSelection,
)
from app.workflows.product_analysis.matching import (
    MAX_CONTENDERS,
    confident_match,
    rank_candidates,
)
from app.workflows.product_analysis.prompts import (
    build_classification_prompt,
    build_explanation_prompt,
    build_extraction_prompt,
    build_selection_prompt,
)
from app.workflows.product_analysis.state import RAGState


async def structure_output_node(state: RAGState) -> dict:
    question = state["question"].strip()
    if is_barcode(question):
        return {"search_query": question}

    model = get_model(
        model_name=LLM_MODEL,
        config={"thinking_level": "medium"},
    ).with_structured_output(ProductExtraction)
    result = await model.ainvoke(build_extraction_prompt(question))
    extraction = (
        result
        if isinstance(result, ProductExtraction)
        else ProductExtraction.model_validate(result)
    )
    search_query = _search_query_from_extraction(extraction)
    if not search_query:
        raise ProductNotFoundError
    return {"search_query": search_query, "extraction": extraction}


async def get_ingredients_info_node(state: RAGState) -> dict:
    search_query = state["search_query"] or state["question"]
    candidates = await search_products(search_query)
    extraction = state["extraction"]
    if is_barcode(search_query) or extraction is None:
        return {"product": candidates[0]}

    matches = rank_candidates(extraction, candidates)
    product = confident_match(matches)
    if product is None:
        contenders = [match.product for match in matches[:MAX_CONTENDERS]]
        product = await _select_product(state["question"], search_query, contenders)
    return {"product": product}


async def classify_ingredients_node(state: RAGState) -> dict:
    product = state["product"]
    if not product:
        return {"ingredients": []}

    model = get_model(
        model_name=LLM_MODEL,
        config={"thinking_level": "medium"},
    ).with_structured_output(IngredientClassification)
    prompt = build_classification_prompt(state["question"], product)
    result = await model.ainvoke(prompt)
    classification = (
        result
        if isinstance(result, IngredientClassification)
        else IngredientClassification.model_validate(result)
    )
    return {"ingredients": [item.model_dump() for item in classification.ingredients]}


async def generate_answer_node(state: RAGState) -> dict:
    product = state["product"]
    if not product:
        return {"answer": ""}

    model = get_model(
        model_name=LLM_MODEL,
        config={"thinking_level": "high"},
    )
    prompt = build_explanation_prompt(
        question=state["question"],
        product=product,
        ingredients=state["ingredients"],
    )
    pieces: list[str] = []
    async for chunk in model.astream(prompt):
        text = message_text(chunk)
        if text:
            pieces.append(text)
    return {"answer": "".join(pieces)}


async def _select_product(
    question: str,
    search_query: str,
    candidates: list[dict],
) -> dict:
    model = get_model(
        model_name=LLM_MODEL,
        config={"thinking_level": "low"},
    ).with_structured_output(ProductSelection)
    result = await model.ainvoke(
        build_selection_prompt(question, search_query, candidates)
    )
    selection = (
        result
        if isinstance(result, ProductSelection)
        else ProductSelection.model_validate(result)
    )
    if not selection.code:
        raise ProductNotFoundError

    code = selection.code.strip()
    for candidate in candidates:
        if candidate["code"] == code:
            return candidate
    # The model echoed a code that is not in the list; trust search ranking.
    return candidates[0]


def _search_query_from_extraction(extraction: ProductExtraction) -> str:
    name = " ".join(extraction.product_name.split())
    brand = " ".join((extraction.brand or "").split())
    if brand and brand.casefold() not in name.casefold():
        return f"{brand} {name}".strip()
    return name
