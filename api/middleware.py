"""
api/middleware.py — Request/response middleware stack.

Contains two middlewares:
  1. RequestLoggingMiddleware — structured access log with timing + correlation ID
  2. RateLimitMiddleware      — per-IP token-bucket rate limiter (no external deps)
"""
from __future__ import annotations

import logging
import threading
import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

logger = logging.getLogger("api.access")


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log every HTTP request with a correlation ID, timing, and status.

    Log format:
        [REQ] <method> <path> | id=<uuid4-prefix>
        [RES] <method> <path> | id=<uuid4-prefix> status=<code> dur=<ms>ms
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        # Assign a short correlation ID for tracing
        req_id = str(uuid.uuid4())[:8]
        start  = time.perf_counter()

        logger.info(
            "[REQ]  %s %s | id=%s client=%s",
            request.method,
            request.url.path,
            req_id,
            request.client.host if request.client else "unknown",
        )

        try:
            response = await call_next(request)
        except Exception as exc:
            elapsed = (time.perf_counter() - start) * 1_000
            logger.error(
                "[ERR]  %s %s | id=%s dur=%.1fms error=%s",
                request.method, request.url.path, req_id, elapsed, exc,
                exc_info=True,
            )
            raise

        elapsed = (time.perf_counter() - start) * 1_000
        logger.info(
            "[RES]  %s %s | id=%s status=%d dur=%.1fms",
            request.method,
            request.url.path,
            req_id,
            response.status_code,
            elapsed,
        )

        # Attach correlation ID to response headers for client-side tracing
        response.headers["X-Request-ID"] = req_id
        return response


# ─────────────────────────────────────────────────────────────────────────────
# Rate Limiting
# ─────────────────────────────────────────────────────────────────────────────

class RateLimitMiddleware(BaseHTTPMiddleware):
    """Per-IP token-bucket rate limiter.

    Two configurable limits:
      • *requests_per_minute*      — applied to all endpoints (default 120)
      • *auth_requests_per_minute* — applied only to ``/api/auth/*`` paths
                                     to throttle brute-force login attempts
                                     (default 30)

    Returns ``429 Too Many Requests`` with a ``Retry-After: 60`` header when
    a bucket is exhausted. No external dependencies — state is in-process.

    Token-bucket algorithm
    ----------------------
    Each IP starts with a full bucket of *limit* tokens.
    Tokens refill at *limit / 60* per second (continuous).
    Each request consumes one token.
    If no token is available the request is rejected.

    Args:
        requests_per_minute:      Global per-IP cap (all paths).
        auth_requests_per_minute: Stricter cap for ``/api/auth/*``.
    """

    # Paths that receive the stricter auth sub-limit
    _AUTH_PREFIXES = ("/api/auth/", "/api/provider/token")

    # Paths that receive a dedicated provider rate-limit bucket
    # (separate from the global bucket so provider traffic doesn't
    # starve regular user traffic — and vice-versa)
    _PROVIDER_PREFIX = "/api/provider/"
    _PROVIDER_LIMIT_PER_MINUTE = 100  # configurable if needed

    def __init__(
        self,
        app,
        requests_per_minute: int = 120,
        auth_requests_per_minute: int = 30,
    ) -> None:
        super().__init__(app)
        self._global_limit = max(1, requests_per_minute)
        self._auth_limit   = max(1, auth_requests_per_minute)

        # buckets: ip → {"tokens": float, "last": monotonic_time}
        # Two dicts — one per limit tier — so auth and global don't share tokens.
        self._global_buckets:   dict[str, dict] = {}
        self._auth_buckets:     dict[str, dict] = {}
        self._provider_buckets: dict[str, dict] = {}
        self._lock = threading.Lock()

        logger.info(
            "RateLimitMiddleware: global=%d req/min, auth=%d req/min",
            self._global_limit,
            self._auth_limit,
        )

    def _consume(
        self,
        buckets: dict,
        ip: str,
        limit: int,
    ) -> bool:
        """Try to consume one token from *ip*'s bucket.

        Returns True (request allowed) or False (rate limited).
        """
        now = time.monotonic()
        with self._lock:
            bucket = buckets.get(ip)
            if bucket is None:
                bucket = {"tokens": float(limit), "last": now}
                buckets[ip] = bucket

            # Refill tokens proportional to time elapsed
            elapsed = now - bucket["last"]
            bucket["tokens"] = min(
                float(limit),
                bucket["tokens"] + elapsed * (limit / 60.0),
            )
            bucket["last"] = now

            if bucket["tokens"] >= 1.0:
                bucket["tokens"] -= 1.0
                return True   # ← request allowed
            return False      # ← rate limited

    async def dispatch(self, request: Request, call_next) -> Response:
        ip = (request.client.host if request.client else "unknown")

        # Check global limit first
        if not self._consume(self._global_buckets, ip, self._global_limit):
            logger.warning("Rate limited (global): ip=%s path=%s", ip, request.url.path)
            return JSONResponse(
                status_code=429,
                content={
                    "error": "Too Many Requests",
                    "detail": "Global rate limit exceeded. Please slow down.",
                    "code": 429,
                },
                headers={"Retry-After": "60"},
            )

        # Apply the stricter auth sub-limit for login/register/token paths
        if request.url.path.startswith(self._AUTH_PREFIXES):
            if not self._consume(self._auth_buckets, ip, self._auth_limit):
                logger.warning("Rate limited (auth): ip=%s path=%s", ip, request.url.path)
                return JSONResponse(
                    status_code=429,
                    content={
                        "error": "Too Many Requests",
                        "detail": "Authentication rate limit exceeded. Please wait before retrying.",
                        "code": 429,
                    },
                    headers={"Retry-After": "60"},
                )

        # Apply the dedicated provider rate limit for all /api/provider/* paths
        if request.url.path.startswith(self._PROVIDER_PREFIX):
            if not self._consume(self._provider_buckets, ip, self._PROVIDER_LIMIT_PER_MINUTE):
                logger.warning("Rate limited (provider): ip=%s path=%s", ip, request.url.path)
                return JSONResponse(
                    status_code=429,
                    content={
                        "error": "Too Many Requests",
                        "detail": "Provider API rate limit exceeded (100 req/min). Please slow down.",
                        "code": 429,
                    },
                    headers={"Retry-After": "60"},
                )

        return await call_next(request)
