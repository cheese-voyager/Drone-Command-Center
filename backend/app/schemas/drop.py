import math

from pydantic import BaseModel, Field, model_validator

from app.core.constants import MAX_DURATION_S


def is_valid_geo(lat: float | None, lon: float | None) -> bool:
    """True bila koordinat lat/lon valid, finite, dalam rentang WGS84, dan bukan (0, 0)."""
    return (
        lat is not None
        and lon is not None
        and math.isfinite(lat)
        and math.isfinite(lon)
        and -90.0 <= lat <= 90.0
        and -180.0 <= lon <= 180.0
        and not (lat == 0.0 and lon == 0.0)
    )


class DropConfigRequest(BaseModel):
    """Body `POST /drop/config`. Field yang tidak diisi tidak diubah."""

    thrust_percent: float | None = Field(None, ge=0, le=100)
    duration_s: float | None = Field(None, gt=0, le=MAX_DURATION_S)


class DropConfig(BaseModel):
    servo_channel: int
    thrust_percent: float
    duration_s: float
    seeds_per_drop: int
    pwm_min: int
    pwm_max: int


class DropRecord(BaseModel):
    """Satu titik drop (lat/lon bernilai None dan gps_fix=False kalau GPS belum fix)."""

    time: float
    lat: float | None = None
    lon: float | None = None
    alt: float | None = None
    gps_fix: bool | None = None
    thrust: float
    duration: float
    seeds_remaining: int | None = None
    session_id: str | None = None

    @model_validator(mode="after")
    def _normalize_gps(self) -> "DropRecord":
        valid = is_valid_geo(self.lat, self.lon)
        if not valid or self.gps_fix is False:
            self.lat = None
            self.lon = None
            self.gps_fix = False
        else:
            self.gps_fix = True
        if self.alt is not None and not math.isfinite(self.alt):
            self.alt = None
        return self
