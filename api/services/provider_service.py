"""
api/services/provider_service.py — Business logic for the Third-Party Provider API.

Responsibilities
────────────────
1. Validate the external provider is a known, verified hospital in MediVerify.
2. Delegate claim submission to the existing ClaimsService so all fraud-scoring,
   pricing-deviation checks, and audit logging happen through the proven code path.
3. Return a ProviderRecordResponse that the router can serialise directly.

Public surface
──────────────
    from api.services.provider_service import ProviderService

    svc = ProviderService(db=db, ledger=ledger, audit_logger=audit_logger)
    result = svc.push_record(payload, client_id="hospital_a")
"""
from __future__ import annotations

import logging
from typing import Any

from fastapi import HTTPException, status

from api.schemas.claims import (
    BillItemRequest,
    ClaimSubmitRequest,
)
from api.schemas.provider import ProviderRecordCreate, ProviderRecordResponse
from api.services.claims_service import ClaimsService

logger = logging.getLogger(__name__)


class ProviderService:
    """Thin orchestration layer for the Third-Party Provider push endpoint.

    Wraps the existing ``ClaimsService.submit_claim`` so that external
    providers benefit from the same fraud scoring, pricing checks, and
    audit logging that internal users get — without duplicating that logic.

    Args:
        db:           A connected ``ledger.db.Database`` instance.
        ledger:       A ``ledger.blockchain.BlockchainLedger`` instance.
        audit_logger: A ``ledger.audit.AuditLogger`` instance.
    """

    def __init__(self, db: Any, ledger: Any, audit_logger: Any) -> None:
        self._db           = db
        self._ledger       = ledger
        self._audit_logger = audit_logger
        self._claims_svc   = ClaimsService(db=db, ledger=ledger, audit_logger=audit_logger)

    # ── Public ───────────────────────────────────────────────────────────────

    def push_record(
        self,
        payload: ProviderRecordCreate,
        *,
        client_id: str,
    ) -> ProviderRecordResponse:
        """Ingest an external medical record and persist it as a pending claim.

        Steps:
        1. Verify the ``hospital_id`` in the payload exists in MediVerify and
           matches the authenticated client (``client_id``).
        2. Convert the provider payload into the existing ``ClaimSubmitRequest``
           shape so ``ClaimsService.submit_claim`` can be reused verbatim.
        3. Wrap the result in a ``ProviderRecordResponse`` and return it.

        Args:
            payload:   Incoming provider payload (validated by Pydantic).
            client_id: Authenticated client identifier from the JWT.

        Returns:
            ``ProviderRecordResponse`` with claim ID, fraud score, and status.

        Raises:
            HTTP 403 if ``client_id`` does not match ``payload.hospital_id``.
            HTTP 400/403/500 propagated from ``ClaimsService.submit_claim``.
        """
        # ── 1. Authorisation: client may only push on behalf of their own hospital ──
        if client_id != payload.hospital_id:
            logger.warning(
                "Provider mismatch: client_id=%r tried to push for hospital_id=%r",
                client_id,
                payload.hospital_id,
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Client '{client_id}' is not authorised to submit records "
                    f"on behalf of hospital '{payload.hospital_id}'."
                ),
            )

        # ── 2. Map provider payload → internal ClaimSubmitRequest ─────────────
        claim_request = ClaimSubmitRequest(
            patient_id=payload.patient_id,
            hospital_id=payload.hospital_id,
            total_amount=payload.total_amount,
            bill_items=[
                BillItemRequest(
                    bill_category=item.bill_category,
                    bill_item_name=item.bill_item_name,
                    quantity=item.quantity,
                    unit_price=item.unit_price,
                    total_price=item.total_price,
                )
                for item in payload.bill_items
            ],
        )

        logger.info(
            "Provider push | client=%s hospital=%s patient=%s amount=%.2f items=%d",
            client_id,
            payload.hospital_id,
            payload.patient_id,
            payload.total_amount,
            len(payload.bill_items),
        )

        # ── 3. Delegate to ClaimsService ──────────────────────────────────────
        result = self._claims_svc.submit_claim(claim_request)

        # ── 4. Wrap in provider-specific response shape ───────────────────────
        return ProviderRecordResponse(
            success=result["success"],
            claim_id=result["claim_id"],
            claim_number=result["claim_number"],
            fraud_score=result["fraud_score"],
            fraud_risk_level=result["fraud_risk_level"],
            status="pending",
            message=result["message"],
            provider_client_id=client_id,
        )
