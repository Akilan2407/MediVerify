"""
api/routers/audit.py — Audit API routes.

GET /audit/report  → full deep-scan integrity report
GET /audit/log     → paginated audit event trail
"""
from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from api.dependencies import get_audit_service
from api.schemas.audit import AuditLogResponse, AuditReportResponse
from api.services.audit_service import AuditService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/audit", tags=["Audit"])


# ─────────────────────────────────────────────────────────────────────────────
# GET /audit/report
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/report",
    response_model=AuditReportResponse,
    status_code=status.HTTP_200_OK,
    summary="Full chain integrity audit report",
    description=(
        "Performs a deep scan of every block in the ledger:\n\n"
        "- **Index continuity** — detects deleted or missing blocks\n"
        "- **Genesis sentinel** — verifies block #0 has the correct origin hash\n"
        "- **Chain linkage** — checks every `previous_hash` link\n"
        "- **Hash recomputation** — re-derives each `current_hash` from scratch\n\n"
        "Returns `integrity: SAFE` when the chain is fully intact, "
        "`COMPROMISED` when critical issues are found, "
        "or `WARNING` for minor anomalies."
    ),
    responses={
        200: {"description": "Integrity report — check `integrity` and `issues` fields"},
        500: {"description": "Internal scan error"},
    },
)
def get_audit_report(
    svc: AuditService = Depends(get_audit_service),
) -> AuditReportResponse:
    return svc.get_report()


# ─────────────────────────────────────────────────────────────────────────────
# GET /audit/log
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/log",
    response_model=AuditLogResponse,
    status_code=status.HTTP_200_OK,
    summary="Paginated audit event trail",
    description=(
        "Returns all recorded audit events in reverse chronological order.\n\n"
        "Each event tracks one of three action types:\n"
        "- `upload` — a bill was added to the ledger\n"
        "- `validation` — a chain integrity scan was run\n"
        "- `verification` — a bill was verified by hash\n\n"
        "Supports optional filtering by `action` and pagination via `limit`/`offset`."
    ),
    responses={
        200: {"description": "Paginated list of audit events"},
        500: {"description": "Internal error reading audit log"},
    },
)
def get_audit_log(
    action: Optional[str] = Query(
        default=None,
        description="Filter by action type: upload | validation | verification",
        pattern="^(upload|validation|verification)$",
    ),
    limit: int = Query(
        default=50,
        ge=1,
        le=500,
        description="Maximum number of events to return (1–500)",
    ),
    offset: int = Query(
        default=0,
        ge=0,
        description="Number of events to skip (for pagination)",
    ),
    svc: AuditService = Depends(get_audit_service),
) -> AuditLogResponse:
    return svc.get_log(action=action, limit=limit, offset=offset)


# ─────────────────────────────────────────────────────────────────────────────
# POST /audit/report/trigger  — Fire-and-forget background scan
# ─────────────────────────────────────────────────────────────────────────────

@router.post(
    "/report/trigger",
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger a background chain integrity scan (non-blocking)",
    description=(
        "Starts a full chain integrity scan in a background thread and returns "
        "immediately with `202 Accepted`. The result can be retrieved via "
        "`GET /audit/report/cached` once the scan completes.\n\n"
        "If a scan is already running, or the cached result is fresher than "
        "`ttl_seconds`, the call is a no-op."
    ),
    responses={
        202: {"description": "Scan triggered or skipped (see `triggered` field)"},
    },
)
async def trigger_audit_report(
    ttl_seconds: int = Query(
        default=300,
        ge=10,
        le=3600,
        description="Minimum age (seconds) of cached result before a new scan runs",
    ),
    svc: AuditService = Depends(get_audit_service),
) -> dict:
    result = await svc.run_in_background(ttl_seconds=ttl_seconds)
    return result


# ─────────────────────────────────────────────────────────────────────────────
# GET /audit/report/cached  — Return last cached result
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/report/cached",
    status_code=status.HTTP_200_OK,
    summary="Return the most recent cached audit result (instant, no scan)",
    description=(
        "Returns the last completed audit scan result from the in-memory cache "
        "without running a new scan. Use `POST /audit/report/trigger` to kick off "
        "a background scan first.\n\n"
        "- `available: false` means no scan has completed yet in this session.\n"
        "- `is_running: true` means a scan is currently in progress."
    ),
)
def get_cached_audit_report(
    svc: AuditService = Depends(get_audit_service),
) -> dict:
    return svc.get_cached_report()
