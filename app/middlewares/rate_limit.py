import math
import time
from collections import deque
from collections.abc import Callable

from fastapi import HTTPException, Request

from app.config.settings import (
    RATE_LIMIT_CLIENT_IP_HEADER,
    RATE_LIMIT_PER_HOUR,
    RATE_LIMIT_PER_MINUTE,
)


class SlidingWindowRateLimiter:
    """In-memory sliding-window limiter keyed by client.

    State lives in the process, so limits reset on restart and are per
    replica. Enough for a single Railway instance; move to Redis if the
    API scales out.
    """

    def __init__(
        self,
        limits: list[tuple[int, float]],
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        # (max requests, window seconds), checked together.
        self._limits = limits
        self._horizon = max(window for _, window in limits)
        self._clock = clock
        self._hits: dict[str, deque[float]] = {}

    def hit(self, key: str) -> float | None:
        """Records a request. Returns seconds to wait if over a limit."""
        now = self._clock()
        self._prune(now)
        hits = self._hits.setdefault(key, deque())

        retry_after = 0.0
        for max_requests, window in self._limits:
            in_window = [t for t in hits if t > now - window]
            if len(in_window) >= max_requests:
                oldest = in_window[-max_requests]
                retry_after = max(retry_after, oldest + window - now)
        if retry_after:
            return retry_after

        hits.append(now)
        return None

    def _prune(self, now: float) -> None:
        cutoff = now - self._horizon
        for key in list(self._hits):
            hits = self._hits[key]
            while hits and hits[0] <= cutoff:
                hits.popleft()
            if not hits:
                del self._hits[key]


def client_key(request: Request, ip_header: str = RATE_LIMIT_CLIENT_IP_HEADER) -> str:
    if ip_header:
        forwarded = request.headers.get(ip_header, "").split(",")[0].strip()
        if forwarded:
            return forwarded
    return request.client.host if request.client else "unknown"


analyze_limiter = SlidingWindowRateLimiter(
    [(RATE_LIMIT_PER_MINUTE, 60), (RATE_LIMIT_PER_HOUR, 3600)]
)


async def limit_analyze(request: Request) -> None:
    """FastAPI dependency. Async so it runs on the event loop, no lock needed."""
    retry_after = analyze_limiter.hit(client_key(request))
    if retry_after is not None:
        raise HTTPException(
            status_code=429,
            detail="Too many analyses. Try again shortly.",
            headers={"Retry-After": str(math.ceil(retry_after))},
        )
