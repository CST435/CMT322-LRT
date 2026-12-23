"""Pydantic request schema for Module 2 (Construction Info & Announcements)."""

from datetime import date
from typing import Literal
from pydantic import BaseModel, Field


class AnnouncementIn(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    type: Literal["ROAD_CLOSURE", "DETOUR", "WALKWAY_CHANGE", "WORK_SCHEDULE"]
    area: str = Field(..., min_length=2, max_length=50)
    nearest_station: str = Field(..., min_length=2, max_length=50)
    location: str = Field(..., min_length=2, max_length=250)
    latitude: float
    longitude: float
    start_date: date
    end_date: date
    working_hours: str = ""
    summary: str = ""
    description: str = ""
    alternative_route: str = ""
    status: Literal["DRAFT", "PUBLISHED"] = "PUBLISHED"
