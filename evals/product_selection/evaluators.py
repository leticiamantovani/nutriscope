"""LangSmith evaluators for product selection.

Each returns one feedback score per run. A score of None means the metric
does not apply to that case, and LangSmith leaves it out of the average.
"""

from evals.product_selection.target import fold


def correct_product(outputs: dict, reference_outputs: dict) -> dict:
    """The picked product is what the user asked for."""
    expect = reference_outputs["expect"]
    if expect.get("not_found"):
        ok = outputs["decision"] == "not_found"
        return _result("correct_product", ok, None if ok else "expected no product")
    if outputs["decision"] == "deferred":
        return _result("correct_product", None, "needs the LLM; run with --llm")
    if not outputs["picked"]:
        return _result("correct_product", False, "no product found")
    failures = check(outputs["picked"], expect)
    return _result("correct_product", not failures, "; ".join(failures) or None)


def picked_without_llm(outputs: dict) -> dict:
    """Share of name searches the scorer settled without an LLM call."""
    if outputs["decision"] not in {"rule", "llm", "deferred"}:
        return _result("picked_without_llm", None)
    return _result("picked_without_llm", outputs["decision"] == "rule")


def correct_in_search(outputs: dict, reference_outputs: dict) -> dict:
    """Retrieval recall: a correct product was among the search results."""
    expect = reference_outputs["expect"]
    if expect.get("not_found") or not outputs["search_query"]:
        return _result("correct_in_search", None)
    ok = any(not check(item, expect) for item in outputs["candidates"])
    return _result("correct_in_search", ok)


def correct_in_contenders(outputs: dict, reference_outputs: dict) -> dict:
    """When the LLM is asked, a correct product is among its options."""
    if not outputs["contenders"]:
        return _result("correct_in_contenders", None)
    expect = reference_outputs["expect"]
    contenders = [c for c in outputs["candidates"] if c["code"] in outputs["contenders"]]
    ok = any(not check(item, expect) for item in contenders)
    return _result("correct_in_contenders", ok)


EVALUATORS = [correct_product, picked_without_llm, correct_in_search, correct_in_contenders]


def check(product: dict, expect: dict) -> list[str]:
    """Unmet expectations for a product; empty means it is a correct pick."""
    text = fold(" ".join([*product["names"], product.get("brands") or ""]))
    failures: list[str] = []

    if (code := expect.get("code")) and product["code"] != code:
        failures.append(f"code is not {code}")
    for word in expect.get("text_all", []):
        if fold(word) not in text:
            failures.append(f"name/brand lacks '{word}'")
    # One list of alternatives, or several lists that must each match.
    groups = expect.get("text_any") or []
    if groups and isinstance(groups[0], str):
        groups = [groups]
    for words in groups:
        if not any(fold(w) in text for w in words):
            failures.append(f"name/brand has none of {words}")
    for word in expect.get("text_none", []):
        if fold(word) in text:
            failures.append(f"name/brand has '{word}'")
    for tag in expect.get("labels_all", []):
        if tag not in product["labels_tags"]:
            failures.append(f"missing label {tag}")
    wanted = expect.get("categories_any")
    if wanted and not any(w in tag for tag in product["categories_tags"] for w in wanted):
        failures.append(f"category matches none of {wanted}")
    return failures


def _result(key: str, ok: bool | None, comment: str | None = None) -> dict:
    return {"key": key, "score": None if ok is None else int(ok), "comment": comment}
