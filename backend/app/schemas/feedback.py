"""Pydantic request schemas for Module 3 (Concern & Feedback Management)."""

from typing import Annotated, Literal
from pydantic import AwareDatetime, BaseModel, Field

from app.security import safe_text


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
    area: Annotated[str, safe_text(min_length=2, max_length=50, message="Choose an area.")]
    nearest_station: Annotated[str, safe_text(min_length=2, max_length=50, message="Choose a station.")]
    location_description: Annotated[str, safe_text(min_length=2, max_length=250, message="Enter the location.")]
    latitude: float | None = Field(None, ge=-90, le=90)
    longitude: float | None = Field(None, ge=-180, le=180)
    description: Annotated[str, safe_text(min_length=10, max_length=2000, message="Describe the problem in at least 10 characters.")]
    incident_time: AwareDatetime  # must include a timezone, e.g. 2026-12-26T09:00:00+08:00


class FeedbackStatusIn(BaseModel):
    # RECEIVED is only the starting status, so officers cannot set it again
    status: Literal["UNDER_REVIEW", "CLOSED"]


class ResponseIn(BaseModel):
    message: Annotated[str, safe_text(min_length=1, max_length=2000, message="Type a reply before sending.")]


class RemarkIn(BaseModel):
    content: Annotated[str, safe_text(min_length=1, max_length=2000, message="Type a remark before adding it.")]
