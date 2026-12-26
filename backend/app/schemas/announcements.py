"""Pydantic request schema for Module 2 (Construction Info & Announcements)."""

from datetime import date
from typing import Annotated, Literal
from pydantic import BaseModel, Field

from app.security import safe_text


class AnnouncementIn(BaseModel):
    title: Annotated[str, safe_text(min_length=3, max_length=200, message="Enter a title.")]
    type: Literal["ROAD_CLOSURE", "DETOUR", "WALKWAY_CHANGE", "WORK_SCHEDULE"]
    area: Annotated[str, safe_text(min_length=2, max_length=50, message="Choose an area.")]
    nearest_station: Annotated[str, safe_text(min_length=2, max_length=50, message="Choose a station.")]
    location: Annotated[str, safe_text(min_length=2, max_length=250, message="Enter the location.")]
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    start_date: date
    end_date: date
    working_hours: Annotated[str, safe_text(max_length=200)] = ""
    summary: Annotated[str, safe_text(max_length=1000)] = ""
    description: Annotated[str, safe_text(max_length=5000)] = ""
    alternative_route: Annotated[str, safe_text(max_length=2000)] = ""
    status: Literal["DRAFT", "PUBLISHED"] = "PUBLISHED"
