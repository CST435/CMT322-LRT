"""Pydantic request schemas for Module 4 (Business Support & Access Requests)."""

from datetime import date, time
from typing import Annotated, Literal
from uuid import UUID
from pydantic import BaseModel, Field

from app.security import safe_text


class BusinessIn(BaseModel):
    name: Annotated[str, safe_text(min_length=2, max_length=120, message="Enter the business name.")]
    category: Annotated[str, safe_text(min_length=2, max_length=80, message="Enter the type of business.")]
    address: Annotated[str, safe_text(min_length=5, max_length=250, message="Enter the full address.")]
    area: Annotated[str, safe_text(min_length=2, max_length=50, message="Choose an area.")]
    nearest_station: Annotated[str, safe_text(min_length=2, max_length=50, message="Choose a station.")]
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    operating_status: Literal["OPEN", "LIMITED_ACCESS", "TEMPORARILY_CLOSED"]
    status_message: Annotated[str, safe_text(min_length=1, max_length=500, message="Enter a short message for customers.")]
    access_route_info: Annotated[str, safe_text(max_length=1000)] = ""
    parking_info: Annotated[str, safe_text(max_length=500)] = ""
    contact_number: Annotated[str, safe_text(max_length=30)] = ""
    opening_hours: Annotated[str, safe_text(max_length=200)] = ""


class AccessRequestIn(BaseModel):
    business_id: UUID
    request_type: Literal["DELIVERY_WINDOW", "TEMPORARY_SIGNAGE", "SAFE_WALKWAY", "OTHER"]
    description: Annotated[str, safe_text(min_length=1, max_length=2000, message="Tell us the details of your request.")]
    preferred_date: date
    start_time: time
    end_time: time


class ReviewIn(BaseModel):
    status: Literal["APPROVED", "REJECTED"]
    officer_remarks: Annotated[str, safe_text(max_length=1000)] = ""
