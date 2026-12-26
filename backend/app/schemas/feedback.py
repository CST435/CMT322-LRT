"""Pydantic request schemas for Module 3 (Concern & Feedback Management)."""

from typing import Literal
from pydantic import AwareDatetime, BaseModel, Field


class FeedbackIn(BaseModel):
    category: Literal[
        "NOISE",
        "DUST",
        "BLOCKED_ACCESS",
        "TRAFFIC_CONGESTION",
        "DAMAGED_ROAD",
        "UNSAFE_WALKWAY",
        "OTHER",
    ]
    area: str = Field(..., min_length=2, max_length=50)
    nearest_station: str = Field(..., min_length=2, max_length=50)
    location_description: str = Field(..., min_length=2, max_length=250)
    latitude: float | None = Field(None, ge=-90, le=90)
    longitude: float | None = Field(None, ge=-180, le=180)
    description: str = Field(..., min_length=10, max_length=2000)
    incident_time: AwareDatetime  # must include a timezone, e.g. 2026-12-26T09:00:00+08:00


class FeedbackStatusIn(BaseModel):
    # RECEIVED is only the starting status, so officers cannot set it again
    status: Literal["UNDER_REVIEW", "CLOSED"]


class ResponseIn(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class RemarkIn(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)
