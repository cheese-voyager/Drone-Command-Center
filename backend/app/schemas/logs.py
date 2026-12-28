"""Schema response untuk endpoint pembacaan log dan status MongoDB."""
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class MongoHealthResponse(BaseModel):
    enabled: bool
    connected: bool
    db_name: str
    queue_size: int
    written_total: int
    dropped_total: int
    active_session_id: str | None = None
    last_error: str | None = None
    collections: dict[str, int] = Field(default_factory=dict)


class FlightSessionRecord(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    drone_id: str
    start: datetime
    end: datetime
    duration_s: float
    distance_km: float
    max_alt_m: float | None = None
    max_speed_mps: float | None = None
    avg_speed_mps: float | None = None
    seeds_start: int | None = None
    seeds_end: int | None = None
    seeds_used: int | None = None
    drop_count: int = 0
    battery_start_percent: float | None = None
    battery_end_percent: float | None = None
    mode_summary: list[str] = Field(default_factory=list)
    sample_count: int = 0
    status: str


class TelemetryLogRecord(BaseModel):
    model_config = ConfigDict(extra="allow")

    ts: datetime
    meta: dict[str, Any] = Field(default_factory=dict)
    lat: float | None = None
    lon: float | None = None
    alt: float | None = None
    speed: float | None = None
    heading_deg: float | None = None
    pitch: float | None = None
    roll: float | None = None
    voltage: float | None = None
    current: float | None = None
    battery_percent: float | None = None
    battery_remaining_mah: float | None = None
    seed_remaining: int | None = None
    gps_fix: int | None = None
    satellites: int | None = None
    hdop: float | None = None
    ekf_ok: bool | None = None
    rssi: int | None = None
    vibration: dict[str, float | None] | None = None
    motors_pwm: list[int] | None = None
    mode: str | None = None
    armed: bool = False
    extra: dict[str, Any] | None = None


class DropLogRecord(BaseModel):
    model_config = ConfigDict(extra="allow")

    drone_id: str
    flight_session_id: str | None = None
    ts: datetime
    time: float
    lat: float | None = None
    lon: float | None = None
    alt: float | None = None
    gps_fix: bool = False
    thrust: float
    duration: float
    seeds_consumed: int = 1
    seeds_remaining: int | None = None
    source: str = "api"
    request_id: str | None = None
    ack_result: str | None = None
    location: dict[str, Any] | None = None


class CommandLogRecord(BaseModel):
    model_config = ConfigDict(extra="allow")

    drone_id: str
    flight_session_id: str | None = None
    ts: datetime
    channel: str
    cmd: str
    request_id: str | None = None
    payload: dict[str, Any] = Field(default_factory=dict)
    ok: bool
    error_code: str | None = None
    error_detail: str | None = None
    duration_ms: float | None = None


class MavlinkEventLogRecord(BaseModel):
    model_config = ConfigDict(extra="allow")

    drone_id: str
    flight_session_id: str | None = None
    ts: datetime
    event_type: str | None = None
    severity: int
    severity_label: str
    text: str
    component: int | None = None
    is_failsafe: bool = False
    lat: float | None = None
    lon: float | None = None
    alt: float | None = None
    gps_fix: bool | None = None
    location: dict[str, Any] | None = None
    data: dict[str, Any] | None = None


class BatterySeedEventRecord(BaseModel):
    model_config = ConfigDict(extra="allow")

    drone_id: str
    flight_session_id: str | None = None
    ts: datetime
    event_type: str
    channel: str
    lat: float | None = None
    lon: float | None = None
    alt: float | None = None
    gps_fix: bool | None = None
    location: dict[str, Any] | None = None
    details: dict[str, Any] = Field(default_factory=dict)


class SystemLogRecord(BaseModel):
    model_config = ConfigDict(extra="allow")

    drone_id: str
    ts: datetime
    level: str
    logger_name: str
    message: str
