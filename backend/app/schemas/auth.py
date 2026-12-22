"""Pydantic request schemas for Module 1 (User Management)."""

from typing import Literal
from pydantic import BaseModel, EmailStr, Field


class RegisterIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    # AUTHORITY_ADMIN cannot be self-registered
    role: Literal["COMMUNITY_USER", "BUSINESS_OWNER", "PROJECT_OFFICER"]
    phone_number: str = ""
    premises_name: str | None = None
    officer_id: str | None = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=72)


class ProfileIn(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=120)
    email: EmailStr | None = None
    phone_number: str | None = None


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    new_password: str = Field(..., min_length=8, max_length=72)


class ReasonIn(BaseModel):
    reason: str = Field(..., min_length=3, max_length=300)
