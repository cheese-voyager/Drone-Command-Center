"""Schema event penerbangan beserta koordinat GPS (takeoff, landing, drop, RTL, dll)."""
import math
from datetime import datetime, timezone
from typing import Any, Literal
from uuid import uuid4

from pydantic import BaseModel, Field, model_validator

from app.schemas.drop import is_valid_geo

FlightEventType = Literal[
    "drop",
    "takeoff",
    "landing",
    "rtl",
    "low_battery",
    "failsafe",
    "waypoint_reached",
    "arm_state_changed",
    "flight_mode_changed",
    "statustext",
    "fence_breach",
]


class FlightEvent(BaseModel):
    """Satu event penerbangan yang dicatat ke `events.json` dan MongoDB."""

    id: str = Field(default_factory=lambda: uuid4().hex[:12])
    type: FlightEventType
    time: float
    ts: datetime
    drone_id: str = "drone1"
    session_id: str | None = None
    lat: float | None = None
    lon: float | None = None
    alt: float | None = None
    gps_fix: bool | None = None
    location: dict[str, Any] | None = None
    data: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def _normalize_geo(self) -> "FlightEvent":
        valid = is_valid_geo(self.lat, self.lon)
        if not valid or self.gps_fix is False:
            self.lat = None
            self.lon = None
            self.gps_fix = False
            self.location = None
        else:
            self.gps_fix = True
            self.location = {
                "type": "Point",
                "coordinates": [float(self.lon), float(self.lat)],  # type: ignore[arg-type]
            }
        if self.alt is not None and not math.isfinite(self.alt):
            self.alt = None
        if self.ts.tzinfo is None:
            self.ts = self.ts.replace(tzinfo=timezone.utc)
        return self


class FlightEventCreateRequest(BaseModel):
    """Body `POST /events` untuk injeksi event GPS dari logger atau klien eksternal."""

    type: FlightEventType
    time: float | None = None
    timestamp: str | datetime | None = None
    session_id: str | None = None
    lat: float | None = None
    lon: float | None = None
    alt: float | None = None
    gps_fix: bool | None = None
    data: dict[str, Any] = Field(default_factory=dict)


class FlightEventBatchRequest(BaseModel):
    """Batch upload event penerbangan."""

    events: list[FlightEventCreateRequest] = Field(min_length=1, max_length=1000)
