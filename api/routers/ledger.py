"""
api/routers/ledger.py — Route handlers for /ledger/*.

Each handler is intentionally thin:
  1. Parse + validate input (Pydantic does this automatically).
  2. Delegate to LedgerService.
  3. Return the response model.

No business logic lives here.
"""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, Path, status

from api.dependencies import get_ledger_service
from api.schemas.ledger import (
    AddBillRequest,
    AddBillResponse,
    AuditResponse,
    VerifyBillResponse,
)
from api.services.ledger_service import LedgerService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ledger", tags=["Ledger"])


# ─────────────────────────────────────────────────────────────────────────────
# POST /ledger/add
# ─────────────────────────────────────────────────────────────────────────────

@router.post(
    "/add",
    response_model=AddBillResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a bill to the ledger",
    description=(
        "Canonicalise the bill JSON, compute its SHA-256 hash, and append "
        "a new immutable block to the blockchain ledger. "
        "Returns the block index and hash for future verification. "
        "Returns **409** if the exact same bill is submitted twice."
    ),
    responses={
        201: {"description": "Bill successfully added to ledger"},
        409: {"description": "Duplicate bill — already in ledger"},
        422: {"description": "Validation error — invalid bill format"},
        500: {"description": "Internal ledger error"},
    },
)
def add_bill(
    body: AddBillRequest,
    svc: LedgerService = Depends(get_ledger_service),
) -> AddBillResponse:
    return svc.add_bill(body.bill)


# ─────────────────────────────────────────────────────────────────────────────
# GET /ledger/verify/{hash}
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/verify/{bill_hash}",
    response_model=VerifyBillResponse,
    status_code=status.HTTP_200_OK,
    summary="Verify a bill's authenticity",
    description=(
        "Look up the ledger block by its SHA-256 hash, re-derive the stored "
        "hash from first principles, and run a full chain integrity scan. "
        "Returns `verified: true` and `tampered: false` only when both the "
        "individual block *and* the full chain are intact."
    ),
    responses={
        200: {"description": "Verification result (check `verified` and `tampered` fields)"},
        400: {"description": "Malformed hash — must be 64 lowercase hex chars"},
        500: {"description": "Internal verification error"},
    },
)
def verify_bill(
    bill_hash: str = Path(
        ...,
        alias="bill_hash",
        title="SHA-256 Bill Hash",
        description="64-character lowercase hex SHA-256 digest of the bill.",
        min_length=64,
        max_length=64,
        pattern="^[0-9a-f]{64}$",
        examples=["a3f4b2c1d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2"],
    ),
    svc: LedgerService = Depends(get_ledger_service),
) -> VerifyBillResponse:
    return svc.verify_bill_by_hash(bill_hash)


# ─────────────────────────────────────────────────────────────────────────────
# GET /ledger/audit
# ─────────────────────────────────────────────────────────────────────────────

@router.get(
    "/audit",
    response_model=AuditResponse,
    status_code=status.HTTP_200_OK,
    summary="Full chain integrity audit",
    description=(
        "Fetch every block in the ledger and re-validate the entire hash chain. "
        "Checks: sequential indices, genesis sentinel, previous_hash linkage, "
        "and current_hash recomputation. "
        "`is_valid: true` means the chain is completely intact."
    ),
    responses={
        200: {"description": "Audit result with chain status and any broken links"},
        500: {"description": "Internal audit error"},
    },
)
def audit_chain(
    svc: LedgerService = Depends(get_ledger_service),
) -> AuditResponse:
    return svc.audit_chain()
