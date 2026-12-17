from pathlib import Path

from dotenv import load_dotenv
import os

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

LLM_MODEL = os.getenv("LLM_MODEL", "gemini-3.7-flash")
OPENFOODFACTS_BASE_URL = os.getenv(
    "OPENFOODFACTS_BASE_URL", "https://world.openfoodfacts.org"
).rstrip("/")
OPENFOODFACTS_SEARCH_URL = os.getenv(
    "OPENFOODFACTS_SEARCH_URL", "https://search.openfoodfacts.org"
).rstrip("/")
# Open Food Facts blocks unidentified clients. Use AppName/Version (contact).
OPENFOODFACTS_USER_AGENT = os.getenv(
    "OPENFOODFACTS_USER_AGENT",
    "NutriScope/0.1 (https://world.openfoodfacts.org)",
)
OPENFOODFACTS_TIMEOUT_SECONDS = float(os.getenv("OPENFOODFACTS_TIMEOUT_SECONDS", "20"))
# Comma-separated list of origins allowed to call the API.
ALLOWED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:3001,http://127.0.0.1:3001",
    ).split(",")
    if origin.strip()
]
# Optional regex for dynamic origins, e.g. Vercel preview deployments.
ALLOWED_ORIGIN_REGEX = os.getenv("ALLOWED_ORIGIN_REGEX") or None
# Per-client limits on /analyze. Each run costs several LLM calls.
RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "5"))
RATE_LIMIT_PER_HOUR = int(os.getenv("RATE_LIMIT_PER_HOUR", "30"))
# Header the edge proxy sets to the real client IP (Railway: X-Real-IP).
# Empty string falls back to the socket address.
RATE_LIMIT_CLIENT_IP_HEADER = os.getenv("RATE_LIMIT_CLIENT_IP_HEADER", "X-Real-IP")
