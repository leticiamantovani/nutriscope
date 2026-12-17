import unittest

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.middlewares import rate_limit
from app.middlewares.rate_limit import SlidingWindowRateLimiter, client_key


class FakeClock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


class TestSlidingWindowRateLimiter(unittest.TestCase):
    def setUp(self) -> None:
        self.clock = FakeClock()
        self.limiter = SlidingWindowRateLimiter([(2, 60), (3, 3600)], clock=self.clock)

    def test_allows_up_to_the_limit(self) -> None:
        self.assertIsNone(self.limiter.hit("a"))
        self.assertIsNone(self.limiter.hit("a"))

    def test_blocks_over_the_limit_with_wait_time(self) -> None:
        self.limiter.hit("a")
        self.clock.now += 10
        self.limiter.hit("a")

        self.assertAlmostEqual(self.limiter.hit("a"), 50)

    def test_window_slides(self) -> None:
        self.limiter.hit("a")
        self.limiter.hit("a")
        self.clock.now += 61

        self.assertIsNone(self.limiter.hit("a"))

    def test_longer_window_still_applies(self) -> None:
        for _ in range(3):
            self.limiter.hit("a")
            self.clock.now += 61

        self.assertAlmostEqual(self.limiter.hit("a"), 3600 - 3 * 61)

    def test_clients_are_independent(self) -> None:
        self.limiter.hit("a")
        self.limiter.hit("a")

        self.assertIsNone(self.limiter.hit("b"))

    def test_rejected_requests_do_not_count(self) -> None:
        self.limiter.hit("a")
        self.limiter.hit("a")
        self.limiter.hit("a")
        self.clock.now += 61

        self.assertIsNone(self.limiter.hit("a"))


class TestLimitAnalyzeDependency(unittest.TestCase):
    def setUp(self) -> None:
        self.original = rate_limit.analyze_limiter
        rate_limit.analyze_limiter = SlidingWindowRateLimiter([(1, 60)], clock=FakeClock())
        app = FastAPI()

        @app.post("/limited", dependencies=[Depends(rate_limit.limit_analyze)])
        async def limited() -> dict[str, str]:
            return {"ok": "yes"}

        self.client = TestClient(app)

    def tearDown(self) -> None:
        rate_limit.analyze_limiter = self.original

    def test_returns_429_with_retry_after(self) -> None:
        headers = {"X-Real-IP": "1.2.3.4"}
        self.assertEqual(self.client.post("/limited", headers=headers).status_code, 200)

        response = self.client.post("/limited", headers=headers)

        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.headers["Retry-After"], "60")

    def test_keys_by_forwarded_ip(self) -> None:
        self.client.post("/limited", headers={"X-Real-IP": "1.2.3.4"})

        response = self.client.post("/limited", headers={"X-Real-IP": "5.6.7.8"})

        self.assertEqual(response.status_code, 200)


class TestClientKey(unittest.TestCase):
    def _request(self, headers: dict[str, str]):
        from starlette.requests import Request

        scope = {
            "type": "http",
            "headers": [(k.lower().encode(), v.encode()) for k, v in headers.items()],
            "client": ("10.0.0.1", 1234),
        }
        return Request(scope)

    def test_uses_proxy_header(self) -> None:
        request = self._request({"X-Real-IP": "1.2.3.4"})
        self.assertEqual(client_key(request, "X-Real-IP"), "1.2.3.4")

    def test_falls_back_to_socket(self) -> None:
        self.assertEqual(client_key(self._request({}), "X-Real-IP"), "10.0.0.1")
        request = self._request({"X-Real-IP": "1.2.3.4"})
        self.assertEqual(client_key(request, ""), "10.0.0.1")
