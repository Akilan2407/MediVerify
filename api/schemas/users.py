from typing import List, Optional
from pydantic import BaseModel, Field


class UserRegisterRequest(BaseModel):
    email: str = Field(..., pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$", description="User email address")
    password: str = Field(..., min_length=6, description="User password")
    user_type: str = Field(..., description="User role: patient | hospital | insurer | admin")
    full_name: str = Field(..., min_length=2, description="User full name")


class UserLoginRequest(BaseModel):
    email: str = Field(..., pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$", description="User email address")
    password: str = Field(..., description="User password")


class UserInfo(BaseModel):
    user_id: str
    email: str
    user_type: str
    full_name: str
    is_verified: bool


class UserAuthResponse(BaseModel):
    success: bool
    user_id: str
    email: str
    user_type: str
    full_name: str
    is_verified: bool
    token: str
    message: str


class HospitalVerifyRequest(BaseModel):
    hospital_id: str = Field(..., description="ID of hospital user to verify")
    is_verified: bool = Field(True, description="Verification status")


class UserVerifyResponse(BaseModel):
    success: bool
    message: str


class UserRoleUpdateRequest(BaseModel):
    user_id: str = Field(..., description="The ID of the user")
    user_type: str = Field(..., description="The role to assign: patient | hospital | insurer | admin")
