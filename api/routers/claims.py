from __future__ import annotations

import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Path, status

from api.dependencies import get_claims_service, get_current_user
from api.schemas.claims import (
    ClaimSubmitRequest,
    ClaimSubmitResponse,
    ClaimApproveRequest,
    ClaimRejectRequest,
    ActionResponse,
    ClaimInfo,
    PricingItem,
    UpdatePricingRequest,
    HospitalPerformanceRow,
)
from api.services.claims_service import ClaimsService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/claims", tags=["Claims Management"])


@router.post(
    "/submit",
    response_model=ClaimSubmitResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a new medical claim",
)
def submit_claim(
    body: ClaimSubmitRequest,
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> dict:
    if current_user["user_type"] not in ("hospital", "patient"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients or hospitals can submit claims."
        )
    return svc.submit_claim(body)


@router.get(
    "/user",
    response_model=List[ClaimInfo],
    status_code=status.HTTP_200_OK,
    summary="Get claims for current user",
)
def get_user_claims(
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> List[dict]:
    # Returns claims filtered by patient/hospital or all for insurer/admin
    return svc.fetch_user_claims(current_user["user_id"], current_user["user_type"])


@router.post(
    "/approve",
    response_model=ActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Approve claim and lock on blockchain (Insurer only)",
)
def approve_claim(
    body: ClaimApproveRequest,
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> dict:
    if current_user["user_type"] != "insurer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Insurers only."
        )
    return svc.approve_claim(body.claim_id, current_user["user_id"])


@router.post(
    "/reject",
    response_model=ActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Reject claim with reason (Insurer only)",
)
def reject_claim(
    body: ClaimRejectRequest,
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> dict:
    if current_user["user_type"] != "insurer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Insurers only."
        )
    return svc.reject_claim(body.claim_id, body.rejection_reason, current_user["user_id"])


# ── Standard Pricing Reference Endpoints ─────────────────────────────────────
# NOTE: These MUST be defined before /{claim_id} to avoid path-parameter shadowing.

@router.get(
    "/pricing/list",
    response_model=List[PricingItem],
    status_code=status.HTTP_200_OK,
    summary="Get standard pricing list",
)
def get_pricing_list(
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> List[dict]:
    return svc.list_pricing()


@router.post(
    "/pricing/update",
    response_model=ActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Update item pricing (Admin only)",
)
def update_pricing(
    body: UpdatePricingRequest,
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> dict:
    if current_user["user_type"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Administrators only."
        )
    return svc.update_pricing(body.id, body.standard_price)


# ── Hospital Performance Endpoints ───────────────────────────────────────────
# NOTE: Also must be before /{claim_id} — "hospitals" would otherwise be
# captured as a claim_id path parameter.

@router.get(
    "/hospitals/performance",
    response_model=List[HospitalPerformanceRow],
    status_code=status.HTTP_200_OK,
    summary="Get hospital fraud statistics (Admin/Insurer only)",
)
def get_hospital_performance(
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> List[dict]:
    if current_user["user_type"] not in ("admin", "insurer"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied."
        )
    return svc.fetch_hospital_performance()


# ── Dynamic path — MUST be last to avoid shadowing static routes above ────────

@router.get(
    "/{claim_id}",
    response_model=ClaimInfo,
    status_code=status.HTTP_200_OK,
    summary="Get detailed claim information",
)
def get_claim_details(
    claim_id: str = Path(..., description="The ID of the claim"),
    current_user: dict = Depends(get_current_user),
    svc: ClaimsService = Depends(get_claims_service),
) -> dict:
    return svc.fetch_claim_by_id(claim_id)
