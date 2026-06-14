"""
api/routers/health.py — Liveness, readiness, and chain-health probes.

These endpoints are unauthenticated and intended for load balancers,
container orchestrators (Docker HEALTHCHECK / Kubernetes probes), and
monitoring dashboards.

Endpoints
---------
GET /health          → 200 always (liveness probe — is the process up?)
GET /health/db       → 200 if DB pool is reachable, 503 otherwise
GET /health/chain    → 200 with chain length and tip block info
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Request, status
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/health", tags=["Health"])


# ── GET /health ───────────────────────────────────────────────────────────────

@router.get(
    "",
    status_code=status.HTTP_200_OK,
    summary="Liveness probe — is the API process alive?",
    description=(
        "Ultra-lightweight check that returns `200 OK` as long as the process "
        "is running. No database I/O. Use this for container liveness probes."
    ),
    response_description="Service is alive",
)
def health_liveness() -> dict:
    return {
        "status": "ok",
        "service": "MediVerify API",
        "ts": datetime.now(timezone.utc).isoformat(),
    }


# ── GET /health/db ────────────────────────────────────────────────────────────

@router.get(
    "/db",
    summary="Readiness probe — is the database reachable?",
    description=(
        "Executes a minimal `SELECT 1` against the PostgreSQL connection pool. "
        "Returns `200` when the database is reachable, `503` otherwise. "
        "Use this for container readiness probes."
    ),
)
def health_db(request: Request) -> JSONResponse:
    db = request.app.state.db
    try:
        with db._cursor() as cur:
            cur.execute("SELECT 1 AS ping;")
            row = cur.fetchone()
            assert row is not None, "empty result from SELECT 1"
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={"status": "ok", "database": "reachable"},
        )
    except Exception as exc:
        logger.warning("Health DB check failed: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "error",
                "database": "unreachable",
                "detail": str(exc),
            },
        )


# ── GET /health/chain ─────────────────────────────────────────────────────────

@router.get(
    "/chain",
    status_code=status.HTTP_200_OK,
    summary="Chain health — total blocks and latest tip",
    description=(
        "Returns the current number of blocks in the ledger and a preview of "
        "the most recent block. No integrity scan is performed — this is a "
        "fast O(1) probe."
    ),
)
def health_chain(request: Request) -> dict:
    ledger = request.app.state.ledger
    length = ledger.chain_length()
    tip    = ledger.get_latest_block()
    return {
        "status": "ok",
        "total_blocks": length,
        "tip_index": tip.index if tip else None,
        "tip_hash_preview": (tip.current_hash[:16] + "…") if tip else None,
        "tip_ts": tip.timestamp.isoformat() if tip else None,
    }
