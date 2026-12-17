from typing import TypedDict

from app.models.api.ingredients import ProductExtraction


class ProductSnapshot(TypedDict):
    code: str
    name: str
    names: list[str]
    brands: str
    url: str
    ingredients_text: str
    ingredient_names: list[str]
    additives_tags: list[str]
    labels_tags: list[str]
    categories_tags: list[str]
    nova_group: int | None
    nutriscore_grade: str | None


class RAGState(TypedDict):
    question: str
    search_query: str
    extraction: ProductExtraction | None
    answer: str
    product: ProductSnapshot | None
    ingredients: list[dict]
