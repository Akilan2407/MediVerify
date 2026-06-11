"""
api/schemas/ledger.py — Pydantic request and response models.

All API inputs/outputs are strictly typed here.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


# ─────────────────────────────────────────────────────────────────────────────
# Request bodies
# ─────────────────────────────────────────────────────────────────────────────

class AddBillRequest(BaseModel):
    """Body for POST /ledger/add."""

    bill: Dict[str, Any] = Field(
        ...,
        description="The bill JSON payload to hash and store in the ledger.",
        examples=[
            {
                "patient_id": "P001",
                "bill_amount": 1500.00,
                "service": "MRI Scan",
                "date": "2024-01-15",
            }
        ],
    )

    @field_validator("bill")
    @classmethod
    def bill_must_not_be_empty(cls, v: dict) -> dict:
        if not v:
            raise ValueError("bill must not be an empty object")
        return v


# ─────────────────────────────────────────────────────────────────────────────
# Shared sub-schemas
# ─────────────────────────────────────────────────────────────────────────────

class BlockInfo(BaseModel):
    """Summary of a single ledger block."""

    index: int
    timestamp: str
    bill_hash: str
    previous_hash: str
    current_hash: str


class ChainError(BaseModel):
    """A single broken-link entry from a chain integrity scan."""

    index: int
    reason: str


# ─────────────────────────────────────────────────────────────────────────────
# Response bodies
# ─────────────────────────────────────────────────────────────────────────────

class AddBillResponse(BaseModel):
    """Response for POST /ledger/add."""

    success: bool
    hash: str = Field(description="SHA-256 of the canonicalised bill JSON.")
    timestamp: str = Field(description="UTC ISO-8601 timestamp of block creation.")
    block_index: int
    message: str


class VerifyBillResponse(BaseModel):
    """Response for GET /ledger/verify/{hash}."""

    verified: bool
    tampered: bool
    message: str
    block_index: Optional[int] = None
    checked_at: str
    chain_errors: List[ChainError] = Field(default_factory=list)


class AuditResponse(BaseModel):
    """Response for GET /ledger/audit."""

    is_valid: bool
    total_blocks: int
    tampered: bool
    broken_links: List[ChainError] = Field(default_factory=list)
    summary: str


class ErrorResponse(BaseModel):
    """Standard error envelope returned on 4xx / 5xx."""

    error: str
    detail: Optional[str] = None
    code: int
