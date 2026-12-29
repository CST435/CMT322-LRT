"""Pydantic request schemas for Module 1 (User Management)."""

from typing import Annotated, Literal
from pydantic import BaseModel, EmailStr, Field

from app.security import safe_text

Name = Annotated[str, safe_text(min_length=2, max_length=120, message="Enter your full name.")]


class RegisterIn(BaseModel):
    name: Name
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=72)
    # AUTHORITY_ADMIN cannot be self-registered
    role: Literal["COMMUNITY_USER", "BUSINESS_OWNER", "PROJECT_OFFICER"]
    phone_number: Annotated[str, safe_text(max_length=30)] = ""
    premises_name: Annotated[str, safe_text(max_length=120)] | None = None
    officer_id: Annotated[str, safe_text(max_length=30)] | None = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=72)


class ProfileIn(BaseModel):
    name: Name | None = None
    email: EmailStr | None = None
    phone_number: Annotated[str, safe_text(max_length=30)] | None = None


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    email: EmailStr
    token: str = Field(..., min_length=6, max_length=12)
    new_password: str = Field(..., min_length=8, max_length=72)


class ReasonIn(BaseModel):
    reason: Annotated[str, safe_text(min_length=3, max_length=300, message="Enter a reason.")]
