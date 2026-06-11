"""
api/middleware.py — Structured request/response logging middleware.

Logs every request with method, path, status code, and duration.
"""
from __future__ import annotations

import logging
import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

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
