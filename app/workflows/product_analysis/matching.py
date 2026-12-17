import re
import unicodedata
from dataclasses import dataclass

from app.models.api.ingredients import ProductExtraction

NAME_WEIGHT = 2.0
# A requested word found only in the brand counts this much. Brands are
# often a parent company or a co-op ("Central Lechera Asturiana" butter for
# "La Lechera"), so a word in the product name is stronger evidence.
BRAND_ONLY_WEIGHT = 0.5
LABEL_WEIGHT = 1.5
# Below one extra word, so the category only breaks ties and never makes up
# for a variant the user did not ask for.
CATEGORY_WEIGHT = 0.2
EXTRA_TOKEN_PENALTY = 0.25
MAX_EXTRA_TOKENS = 4
MAX_CONTENDERS = 5

_TOKEN_RE = re.compile(r"[a-z0-9]+")
# Words that do not tell two products apart. Sizes (750g, 1.5l) are dropped
# because they contain digits.
_NOISE = {"original", "classic", "taste", "the", "and", "with", "de", "di", "du", "la", "le"}


@dataclass(frozen=True)
class Match:
    product: dict
    score: float
    # Every requested name word and label was found on the product.
    complete: bool


def rank_candidates(extraction: ProductExtraction, candidates: list[dict]) -> list[Match]:
    """Score candidates against what the user asked for, best first.

    Names and brands are compared as accent-free tokens. Labels and the
    category are compared against Open Food Facts taxonomy tags, which are
    English whatever language the package is in. The sort is stable, so ties
    keep the search ranking.
    """
    wanted = tokens(f"{extraction.brand or ''} {extraction.product_name}")
    labels = [tokens(label) for label in extraction.labels]
    category = tokens(extraction.category or "")
    matches = [_score(item, wanted, labels, category) for item in candidates]
    return sorted(matches, key=lambda match: match.score, reverse=True)


def confident_match(matches: list[Match]) -> dict | None:
    """Best product when it fully matches the request, else None.

    A partial best usually means the name is printed in another language or
    the requested variant is missing, which token matching cannot settle.
    """
    if not matches or not matches[0].complete:
        return None
    return matches[0].product


def tokens(text: str) -> set[str]:
    ascii_text = (
        unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().casefold()
    )
    return {
        _singular(token)
        for token in _TOKEN_RE.findall(ascii_text)
        if len(token) > 1
        and token not in _NOISE
        and not any(char.isdigit() for char in token)
    }


def _singular(token: str) -> str:
    if len(token) > 3 and token.endswith("s") and not token.endswith("ss"):
        return token[:-1]
    return token


def _tag_tokens(tags: list[str]) -> list[set[str]]:
    return [tokens(tag.split(":", 1)[-1].replace("-", " ")) for tag in tags]


def _matches_any(wanted: set[str], tag_tokens: list[set[str]]) -> bool:
    return bool(wanted) and any(wanted <= tag for tag in tag_tokens)


def _best_overlap(wanted: set[str], tag_tokens: list[set[str]]) -> float:
    """Share of the words found in the closest tag: "sweetened condensed
    milk" against `en:condensed-milks` is 2/3."""
    if not wanted:
        return 0.0
    return max((len(wanted & tag) / len(wanted) for tag in tag_tokens), default=0.0)


def _score(
    product: dict,
    wanted: set[str],
    labels: list[set[str]],
    category: set[str],
) -> Match:
    brand = tokens(product.get("brands") or "")
    names = [tokens(name) for name in product.get("names") or [product.get("name") or ""]]
    # The name closest to the request, e.g. "Coca cola zero" rather than
    # "Zero Zuccheri" for the same Italian can.
    name = max(
        names,
        key=lambda item: (len(wanted & item), len(wanted & (item | brand)), -len(item - wanted)),
    )

    in_name = len(wanted & name)
    brand_only = len((wanted - name) & brand)
    coverage = (in_name + brand_only) / len(wanted) if wanted else 0.0
    name_score = (in_name + BRAND_ONLY_WEIGHT * brand_only) / len(wanted) if wanted else 0.0
    # Words of a requested label ("sugar" in "Zero Sugar") are not extras.
    extra = len(name - wanted - set().union(*labels))
    score = NAME_WEIGHT * name_score - EXTRA_TOKEN_PENALTY * min(extra, MAX_EXTRA_TOKENS)

    tags = _tag_tokens(
        (product.get("labels_tags") or []) + (product.get("categories_tags") or [])
    )
    found = sum(_matches_any(label, tags) for label in labels)
    if labels:
        score += LABEL_WEIGHT * found / len(labels)
    score += CATEGORY_WEIGHT * _best_overlap(
        category, _tag_tokens(product.get("categories_tags") or [])
    )

    complete = coverage == 1 and found == len(labels)
    return Match(product=product, score=score, complete=complete)
