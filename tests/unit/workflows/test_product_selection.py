import unittest
from unittest.mock import AsyncMock, MagicMock, patch

from app.clients.open_food_facts import ProductNotFoundError
from app.models.api.ingredients import ProductExtraction, ProductSelection
from app.workflows.product_analysis.matching import confident_match, rank_candidates
from app.workflows.product_analysis.nodes import get_ingredients_info_node
from app.workflows.product_analysis.state import RAGState


def _candidate(
    code: str,
    names: list[str],
    brands: str,
    labels: list[str] | None = None,
    categories: list[str] | None = None,
) -> dict:
    return {
        "code": code,
        "name": names[0],
        "names": names,
        "brands": brands,
        "url": f"https://world.openfoodfacts.org/product/{code}",
        "ingredients_text": "Sugar, palm oil",
        "ingredient_names": ["Sugar", "Palm oil"],
        "additives_tags": [],
        "labels_tags": labels or [],
        "categories_tags": categories or [],
        "nova_group": 4,
        "nutriscore_grade": "e",
    }


SPREADS = ["en:hazelnut-spreads", "en:cocoa-and-hazelnuts-spreads"]
NUTELLA_BISCUITS = _candidate("8000500310427", ["Nutella B-ready"], "Ferrero")
NUTELLA_PLANT = _candidate(
    "8000500426494",
    ["Nutella Plant-Based"],
    "Ferrero",
    labels=["en:vegetarian", "en:vegan", "en:plant-based"],
    categories=SPREADS,
)
NUTELLA = _candidate(
    "3017620422003",
    ["Nutella"],
    "Ferrero, Nutella",
    labels=["en:vegetarian", "en:no-gluten"],
    categories=SPREADS,
)
NUTELLA_FR = _candidate(
    "3017620425035", ["Nutella pâte à tartiner"], "Ferrero", categories=SPREADS
)
COKE = _candidate(
    "5449000000439",
    ["Coca-Cola", "Coca Cola Original Taste 1.5L"],
    "Coca-Cola",
    categories=["en:colas", "en:cola-with-sugar"],
)
COKE_ZERO_IT = _candidate(
    "90375323",
    ["Zero Zuccheri", "Coca cola zero"],
    "Coca-Cola",
    labels=["en:low-or-no-sugar", "en:no-sugar"],
    categories=["en:colas", "en:diet-sodas"],
)


def _pick(extraction: ProductExtraction, candidates: list[dict]) -> dict | None:
    return confident_match(rank_candidates(extraction, candidates))


class TestMatching(unittest.TestCase):
    def test_prefers_classic_product_over_spin_offs(self) -> None:
        extraction = ProductExtraction(product_name="Nutella")
        pick = _pick(extraction, [NUTELLA_BISCUITS, NUTELLA_PLANT, NUTELLA])
        self.assertIs(pick, NUTELLA)

    def test_label_from_taxonomy_matches_other_wording(self) -> None:
        # "nutella vegana": the package says Plant-Based, the tag says vegan.
        extraction = ProductExtraction(product_name="Nutella", labels=["vegan"])
        pick = _pick(extraction, [NUTELLA, NUTELLA_PLANT])
        self.assertIs(pick, NUTELLA_PLANT)

    def test_matches_any_known_name_and_ignores_accents_and_sizes(self) -> None:
        extraction = ProductExtraction(product_name="Coca-Cola Zero", labels=["no sugar"])
        pick = _pick(extraction, [COKE, COKE_ZERO_IT])
        self.assertIs(pick, COKE_ZERO_IT)

    def test_variant_is_not_picked_when_user_named_plain_product(self) -> None:
        extraction = ProductExtraction(product_name="Coca-Cola")
        pick = _pick(extraction, [COKE_ZERO_IT, COKE])
        self.assertIs(pick, COKE)

    def test_missing_requested_label_is_not_confident(self) -> None:
        extraction = ProductExtraction(product_name="Nutella", labels=["organic"])
        self.assertIsNone(_pick(extraction, [NUTELLA, NUTELLA_PLANT]))

    def test_word_in_name_beats_word_only_in_brand(self) -> None:
        butter = _candidate(
            "8410297132223",
            ["Mantequilla Ligera"],
            "Central Lechera Asturiana",
            categories=["en:dairy-spreads", "en:butters"],
        )
        condensed = _candidate(
            "8410100000152",
            ["La Lechera leche condensada"],
            "Nestlé",
            categories=["en:dairies", "en:condensed-milks"],
        )
        extraction = ProductExtraction(
            product_name="La Lechera", category="sweetened condensed milk"
        )
        self.assertIs(_pick(extraction, [butter, condensed]), condensed)

    def test_category_does_not_make_up_for_variant_words(self) -> None:
        gluten_free = _candidate(
            "8076809545440",
            ["Gluten-Free Spaghetti"],
            "Barilla",
            categories=["en:pastas", "en:spaghetti", "en:gluten-free-pasta"],
        )
        plain = _candidate("76808005", ["Barilla Spaghetti"], "Barilla")
        extraction = ProductExtraction(
            product_name="Spaghetti", brand="Barilla", category="pasta"
        )
        self.assertIs(_pick(extraction, [gluten_free, plain]), plain)

    def test_name_in_another_language_is_not_confident(self) -> None:
        extraction = ProductExtraction(product_name="Hazelnut spread", brand="Ferrero")
        self.assertIsNone(_pick(extraction, [NUTELLA_FR]))


def _state(search_query: str, extraction: ProductExtraction | None) -> RAGState:
    return RAGState(
        question="is nutella healthy?",
        search_query=search_query,
        extraction=extraction,
        answer="",
        product=None,
        ingredients=[],
    )


def _model_returning(code: str | None) -> MagicMock:
    structured = MagicMock()
    structured.ainvoke = AsyncMock(return_value=ProductSelection(code=code))
    model = MagicMock()
    model.with_structured_output.return_value = structured
    return model


@patch(
    "app.workflows.product_analysis.nodes.search_products",
    new_callable=AsyncMock,
    return_value=[NUTELLA_BISCUITS, NUTELLA],
)
class TestGetIngredientsInfoNode(unittest.IsolatedAsyncioTestCase):
    async def test_confident_match_skips_model(self, _search: AsyncMock) -> None:
        extraction = ProductExtraction(product_name="Nutella")
        with patch("app.workflows.product_analysis.nodes.get_model") as get_model:
            result = await get_ingredients_info_node(_state("Nutella", extraction))

        get_model.assert_not_called()
        self.assertIs(result["product"], NUTELLA)

    async def test_ambiguous_match_asks_model(self, _search: AsyncMock) -> None:
        extraction = ProductExtraction(product_name="Nutella", labels=["organic"])
        with patch(
            "app.workflows.product_analysis.nodes.get_model",
            return_value=_model_returning(NUTELLA_BISCUITS["code"]),
        ):
            result = await get_ingredients_info_node(_state("Nutella", extraction))

        self.assertIs(result["product"], NUTELLA_BISCUITS)

    async def test_unknown_code_from_model_falls_back_to_best_ranked(
        self, _search: AsyncMock
    ) -> None:
        extraction = ProductExtraction(product_name="Nutella", labels=["organic"])
        with patch(
            "app.workflows.product_analysis.nodes.get_model",
            return_value=_model_returning("999"),
        ):
            result = await get_ingredients_info_node(_state("Nutella", extraction))

        self.assertIs(result["product"], NUTELLA)

    async def test_model_rejecting_all_raises_not_found(self, _search: AsyncMock) -> None:
        extraction = ProductExtraction(product_name="Nutella", labels=["organic"])
        with patch(
            "app.workflows.product_analysis.nodes.get_model",
            return_value=_model_returning(None),
        ):
            with self.assertRaises(ProductNotFoundError):
                await get_ingredients_info_node(_state("Nutella", extraction))

    async def test_barcode_takes_the_product_directly(self, _search: AsyncMock) -> None:
        with patch("app.workflows.product_analysis.nodes.get_model") as get_model:
            result = await get_ingredients_info_node(_state("3017620422003", None))

        get_model.assert_not_called()
        self.assertIs(result["product"], NUTELLA_BISCUITS)
