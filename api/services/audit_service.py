"""
api/services/audit_service.py — Orchestration layer for the audit system.
"""
from __future__ import annotations

import logging
from typing import Any, Optional

from fastapi import HTTPException, status

from ledger.audit import AuditAnalyzer, AuditLogger, AuditAction, AuditStatus

from api.schemas.audit import (
    AuditEventSchema,
    AuditLogResponse,
    AuditReportResponse,
    IssueSchema,
)

logger = logging.getLogger(__name__)


class AuditService:
    """Wraps AuditAnalyzer and AuditLogger for the API layer."""

    def __init__(self, db: Any, ledger: Any, audit_logger: AuditLogger) -> None:
        self._db           = db
        self._ledger       = ledger
        self._audit_logger = audit_logger

    # ── GET /audit/report ─────────────────────────────────────────────────────

    def get_report(self) -> AuditReportResponse:
        """Run a full deep scan and return the integrity report."""
        logger.info("AuditService.get_report() called")

        try:
            analyzer = AuditAnalyzer(self._db, self._ledger)
            report   = analyzer.run()
        except Exception as exc:
            logger.error("AuditAnalyzer failed: %s", exc, exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Audit scan failed due to an internal error.",
            )

        # Log the validation action itself
        self._audit_logger.log(
            AuditAction.VALIDATION,
            status=AuditStatus.SUCCESS if report.integrity.value == "SAFE"
                   else AuditStatus.WARNING,
            detail=report.summary,
        )

        return AuditReportResponse(
            integrity=report.integrity.value,
            issues=[
                IssueSchema(
                    type=i.type,
                    severity=i.severity.value,
                    block_index=i.block_index,
                    bill_hash=i.bill_hash,
                    reason=i.reason,
                )
                for i in report.issues
            ],
            total_blocks=report.total_blocks,
            events_logged=report.events_logged,
            checked_at=report.checked_at.isoformat(),
            summary=report.summary,
        )

    # ── GET /audit/log ────────────────────────────────────────────────────────

    def get_log(
        self,
        action: Optional[str] = None,
        limit:  int           = 100,
        offset: int           = 0,
    ) -> AuditLogResponse:
        """Fetch paginated audit events."""
        logger.info(
            "AuditService.get_log() | action=%s limit=%d offset=%d",
            action, limit, offset,
        )

        try:
            rows  = self._db.fetch_audit_events(action=action, limit=limit, offset=offset)
            total = self._db.count_audit_events()
        except Exception as exc:
            logger.error("fetch_audit_events failed: %s", exc, exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve audit log.",
            )

        events = [
            AuditEventSchema(
                id=r["id"],
                action=r["action"],
                status=r["status"],
                bill_hash=r.get("bill_hash"),
                block_index=r.get("block_index"),
                actor=r.get("actor"),
                detail=r.get("detail"),
                created_at=r["created_at"].isoformat()
                    if hasattr(r["created_at"], "isoformat")
                    else str(r["created_at"]),
            )
            for r in rows
        ]

        return AuditLogResponse(
            total=total,
            limit=limit,
            offset=offset,
            action=action,
            events=events,
        )
