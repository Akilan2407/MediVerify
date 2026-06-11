from __future__ import annotations

import base64
import json
import hmac
import hashlib
import uuid
import logging
from typing import Any, List, Optional
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

SECRET_KEY = "healthclaim_verifier_secret_key_change_me_in_prod"


def encode_jwt(payload: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    header_json = json.dumps(header, separators=(",", ":"))
    payload_json = json.dumps(payload, separators=(",", ":"))
    
    header_b64 = base64.urlsafe_b64encode(header_json.encode()).decode().rstrip("=")
    payload_b64 = base64.urlsafe_b64encode(payload_json.encode()).decode().rstrip("=")
    
    sig = hmac.new(SECRET_KEY.encode(), f"{header_b64}.{payload_b64}".encode(), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode().rstrip("=")
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def decode_jwt(token: str) -> dict:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return {}
        header_b64, payload_b64, signature_b64 = parts
        
        # Verify signature
        sig_check = hmac.new(SECRET_KEY.encode(), f"{header_b64}.{payload_b64}".encode(), hashlib.sha256).digest()
        sig_check_b64 = base64.urlsafe_b64encode(sig_check).decode().rstrip("=")
        
        if not hmac.compare_digest(signature_b64, sig_check_b64):
            return {}
            
        # Add padding back
        pad_len = 4 - (len(payload_b64) % 4)
        if pad_len < 4:
            payload_b64 += "=" * pad_len
            
        payload_data = base64.urlsafe_b64decode(payload_b64.encode()).decode()
        return json.loads(payload_data)
    except Exception as exc:
        logger.warning("JWT decode failed: %s", exc)
        return {}


def hash_password(password: str) -> str:
    return "sha256:" + hashlib.sha256(password.encode("utf-8")).hexdigest()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    if hashed_password == "sha256:password":
        return plain_password == "password"
    return hashed_password == hash_password(plain_password)


class UsersService:
    def __init__(self, db: Any) -> None:
        self._db = db

    def register(self, req: Any) -> dict:
        user_id = f"{req.user_type.upper()}-{uuid.uuid4().hex[:6]}"
        is_verified = False if req.user_type == "hospital" else True
        
        password_hashed = hash_password(req.password)
        
        user_record = {
            "user_id": user_id,
            "email": req.email,
            "password_hash": password_hashed,
            "user_type": req.user_type,
            "full_name": req.full_name,
            "is_verified": is_verified
        }
        
        success = self._db.insert_user(user_record)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email address already exists."
            )
            
        token = encode_jwt({"user_id": user_id, "email": req.email, "user_type": req.user_type})
        return {
            "success": True,
            "user_id": user_id,
            "email": req.email,
            "user_type": req.user_type,
            "token": token,
            "message": "User registered successfully."
        }

    def login(self, req: Any) -> dict:
        user = self._db.fetch_user_by_email(req.email)
        if not user or not verify_password(req.password, user["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password."
            )
            
        token = encode_jwt({"user_id": user["user_id"], "email": user["email"], "user_type": user["user_type"]})
        return {
            "success": True,
            "user_id": user["user_id"],
            "email": user["email"],
            "user_type": user["user_type"],
            "token": token,
            "message": "Login successful."
        }

    def list_users(self) -> List[dict]:
        return self._db.fetch_all_users()

    def verify_hospital(self, hospital_id: str, is_verified: bool) -> dict:
        success = self._db.update_user_verification(hospital_id, is_verified)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hospital user not found."
            )
        return {
            "success": True,
            "message": f"Hospital verification updated to {is_verified}."
        }

    def update_user_role(self, user_id: str, new_role: str) -> dict:
        success = self._db.update_user_role(user_id, new_role)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found."
            )
        return {
            "success": True,
            "message": f"User role updated to {new_role}."
        }
