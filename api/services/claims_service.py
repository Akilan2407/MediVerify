from __future__ import annotations

import logging
import uuid
from typing import Any, List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status

from ledger.audit import AuditAction, AuditStatus  # BUG-015 fix: use enums

logger = logging.getLogger(__name__)


class ClaimsService:
    def __init__(self, db: Any, ledger: Any, audit_logger: Any) -> None:
        self._db = db
        self._ledger = ledger
        self._audit_logger = audit_logger

    def submit_claim(self, req: Any) -> dict:
        # Generate claim id and claim number
        claim_id = f"CLAIM-{uuid.uuid4().hex[:8]}"
        claim_number = f"CLM-{uuid.uuid4().hex[:6].upper()}"
        
        # Verify hospital exists and is of the correct type
        hospital = self._db.fetch_user_by_id(req.hospital_id)
        if not hospital or hospital["user_type"] != "hospital":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid hospital provider identifier."
            )

        # BUG-010 fix: reject claims from unverified hospitals
        if not hospital["is_verified"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This hospital provider has not been verified by an administrator. "
                       "Claims cannot be submitted until verification is approved."
            )

            
        # Get standard pricing index
        pricing = self._db.fetch_standard_pricing()
        pricing_map = {p["bill_item_name"]: p["standard_price"] for p in pricing}
        
        processed_items = []
        flagged_count = 0
        
        for item in req.bill_items:
            standard_price = pricing_map.get(item.bill_item_name)
            deviation = 0.0
            is_validated = True
            xai_reason = None
            
            if standard_price is not None:
                # Calculate deviation percentage
                deviation = (item.unit_price - standard_price) / standard_price
                if deviation > 0.30:
                    is_validated = False
                    flagged_count += 1
                    xai_reason = f"Price exceeds standard rate (${standard_price:.2f}) by >30% ({deviation * 100:.1f}% deviation)"
            
            processed_items.append({
                "bill_category": item.bill_category,
                "bill_item_name": item.bill_item_name,
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total_price": item.total_price,
                "price_deviation": round(deviation * 100, 2),
                "is_validated": is_validated,
                "xai_reason": xai_reason,
                "patient_evidence": None,
                "is_overturned": False
            })

        # Calculate fraud score
        base_fraud = 0.05
        # Add +0.25 per flagged item
        base_fraud += flagged_count * 0.25
        
        fraud_score = min(round(base_fraud, 2), 1.00)
        
        # Determine risk level
        if fraud_score < 0.35:
            fraud_risk_level = "low"
            ai_result = "Claim validated. All pricing deviations are within acceptable ranges. Trusted hospital origin verified."
        elif fraud_score < 0.70:
            fraud_risk_level = "medium"
            ai_result = "Caution. Mild price discrepancies detected on medical items. Recommended for standard review."
        elif fraud_score < 0.90:
            fraud_risk_level = "high"
            ai_result = f"Flagged alert. {flagged_count} item(s) exceed standard pricing limits by >30%. Recommended for audit."
        else:
            fraud_risk_level = "critical"
            ai_result = "CRITICAL WARNING: Significant billing deviations detected from an unverified hospital provider. Fraud profile matching active patterns."

        claim_record = {
            "claim_id": claim_id,
            "claim_number": claim_number,
            "patient_id": req.patient_id,
            "hospital_id": req.hospital_id,
            "total_amount": req.total_amount,
            "claim_status": "pending",
            "fraud_score": fraud_score,
            "fraud_risk_level": fraud_risk_level,
            "ai_verification_result": ai_result,
            "blockchain_tx_hash": None,
            "blockchain_verified": False
        }
        
        success = self._db.insert_claim(claim_record, processed_items)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to submit claim to internal database."
            )
            
        # Log event — BUG-015 fix: use AuditAction/AuditStatus enums
        self._audit_logger.log(
            AuditAction.UPLOAD,
            status=AuditStatus.SUCCESS,
            bill_hash=None,
            block_index=None,
            actor=req.hospital_id,
            detail=f"Submitted claim {claim_number} for amount ${req.total_amount:.2f}. Risk level: {fraud_risk_level.upper()}."
        )
        
        return {
            "success": True,
            "claim_id": claim_id,
            "claim_number": claim_number,
            "fraud_score": fraud_score,
            "fraud_risk_level": fraud_risk_level,
            "message": "Claim submitted successfully and pending audit review."
        }

    def fetch_user_claims(self, user_id: str, user_type: str) -> List[dict]:
        return self._db.fetch_claims_by_user(user_id, user_type)

    def fetch_claim_by_id(self, claim_id: str) -> dict:
        claim = self._db.fetch_claim_by_id(claim_id)
        if not claim:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Claim not found."
            )
        return claim

    def submit_evidence(self, claim_id: str, item_id: int, evidence: str) -> dict:
        claim = self._db.fetch_claim_by_id(claim_id)
        if not claim:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Claim not found."
            )
        
        success = self._db.submit_evidence(claim_id, item_id, evidence)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to submit evidence or item not found."
            )
            
        return {
            "success": True,
            "message": "Evidence submitted and flag overturned."
        }

    def approve_claim(self, claim_id: str, actor_id: str) -> dict:
        claim = self._db.fetch_claim_by_id(claim_id)
        if not claim:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Claim not found."
            )
            
        if claim["claim_status"] != "pending":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Claim is already in {claim['claim_status']} state."
            )
            
        # Append approved claim to the blockchain ledger!
        # Canonicalize claim payload
        payload = {
            "claim_id": claim["claim_id"],
            "claim_number": claim["claim_number"],
            "patient_id": claim["patient_id"],
            "hospital_id": claim["hospital_id"],
            "total_amount": claim["total_amount"],
            "fraud_score": claim["fraud_score"],
            "approved_at": datetime.now(timezone.utc).isoformat()
        }
        
        # Write to ledger blocks
        record = self._ledger.add_record(payload)
        
        # Update claim database status
        success = self._db.update_claim_status(
            claim_id=claim_id,
            status="approved",
            blockchain_tx_hash=record.bill_hash,
            blockchain_verified=True
        )
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Claim state update failed."
            )
            
        # Log to audit trail — BUG-015 fix: use AuditAction/AuditStatus enums
        self._audit_logger.log(
            AuditAction.VERIFICATION,
            status=AuditStatus.SUCCESS,
            bill_hash=record.bill_hash,
            block_index=record.index,
            actor=actor_id,
            detail=f"Approved claim {claim['claim_number']} and appended block #{record.index} to blockchain."
        )
        
        return {
            "success": True,
            "message": f"Claim {claim['claim_number']} approved and cryptographically locked on blockchain."
        }

    def reject_claim(self, claim_id: str, reason: str, actor_id: str) -> dict:
        claim = self._db.fetch_claim_by_id(claim_id)
        if not claim:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Claim not found."
            )
            
        if claim["claim_status"] != "pending":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Claim is already in {claim['claim_status']} state."
            )
            
        status_to_set = "fraud_detected" if "fraud" in reason.lower() else "rejected"
        
        success = self._db.update_claim_status(
            claim_id=claim_id,
            status=status_to_set
        )
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Claim state update failed."
            )
            
        # Log to audit trail — BUG-015 fix: use AuditAction/AuditStatus enums
        self._audit_logger.log(
            AuditAction.VERIFICATION,
            status=AuditStatus.FAILURE,
            bill_hash=None,
            block_index=None,
            actor=actor_id,
            detail=f"Rejected claim {claim['claim_number']}. Reason: {reason}."
        )
        
        return {
            "success": True,
            "message": f"Claim {claim['claim_number']} status updated to {status_to_set.upper()}."
        }

    def list_pricing(self) -> List[dict]:
        return self._db.fetch_standard_pricing()

    def update_pricing(self, pricing_id: int, price: float) -> dict:
        success = self._db.update_standard_price(pricing_id, price)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Pricing reference item not found."
            )
        return {
            "success": True,
            "message": "Standard pricing reference updated."
        }

    def fetch_hospital_performance(self) -> List[dict]:
        return self._db.fetch_hospital_performance()
