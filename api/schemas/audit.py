"""
api/schemas/audit.py — Pydantic models for the audit API endpoints.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


# ── Sub-models ────────────────────────────────────────────────────────────────

class IssueSchema(BaseModel):
    """One integrity issue detected in the chain."""
    type:        str
    severity:    str
    block_index: Optional[int] = None
    bill_hash:   Optional[str] = None
    reason:      str


class AuditEventSchema(BaseModel):
    """One event from the audit trail."""
    id:          int
    action:      str
    status:      str
    bill_hash:   Optional[str] = None
    block_index: Optional[int] = None
    actor:       Optional[str] = None
    detail:      Optional[str] = None
    created_at:  str


# ── Response models ───────────────────────────────────────────────────────────

class AuditReportResponse(BaseModel):
    """Response for GET /audit/report."""
    integrity:     str   = Field(description='"SAFE" | "WARNING" | "COMPROMISED"')
    issues:        List[IssueSchema] = Field(default_factory=list)
    total_blocks:  int
    events_logged: int
    checked_at:    str
    summary:       str


class AuditLogResponse(BaseModel):
    """Response for GET /audit/log."""
    total:  int
    limit:  int
    offset: int
    action: Optional[str] = None
    events: List[AuditEventSchema]
