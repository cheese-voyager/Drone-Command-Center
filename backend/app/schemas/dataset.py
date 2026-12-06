"""Validated payload for uploading a completed flight dataset."""
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class FlightDataset(BaseModel):
    model_config = ConfigDict(extra="forbid")

    session_id: str = Field(min_length=1, max_length=128, pattern=r"^[A-Za-z0-9_.-]+$")
    session: dict[str, Any]
    flight_telemetry: dict[str, Any]
    mission_and_dropper: dict[str, Any]
    messages: list[dict[str, Any]]
    merged_telemetry: list[dict[str, Any]]
    message_summary: list[dict[str, Any]] = Field(default_factory=list)
