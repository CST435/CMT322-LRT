"""Pydantic request schemas for Module 4 (Business Support & Access Requests)."""

from datetime import date, time
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, Field


class BusinessIn(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    category: str = Field(..., min_length=2, max_length=80)
    address: str = Field(..., min_length=5, max_length=250)
    area: str = Field(..., min_length=2, max_length=50)
    nearest_station: str = Field(..., min_length=2, max_length=50)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    operating_status: Literal["OPEN", "LIMITED_ACCESS", "TEMPORARILY_CLOSED"]
    status_message: str = Field(..., min_length=1, max_length=500)
    access_route_info: str = Field("", max_length=1000)
    parking_info: str = Field("", max_length=500)
    contact_number: str = Field("", max_length=30)
    opening_hours: str = Field("", max_length=200)


class AccessRequestIn(BaseModel):
    business_id: UUID
    request_type: Literal["DELIVERY_WINDOW", "TEMPORARY_SIGNAGE", "SAFE_WALKWAY", "OTHER"]
    description: str = Field(..., min_length=1, max_length=2000)
    preferred_date: date
    start_time: time
    end_time: time


class ReviewIn(BaseModel):
    status: Literal["APPROVED", "REJECTED"]
    officer_remarks: str = Field("", max_length=1000)
