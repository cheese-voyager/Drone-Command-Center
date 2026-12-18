"""Schemas for normalized Pixhawk-only telemetry ingestion and derived metrics."""
from typing import Literal

from pydantic import BaseModel, Field

SignalStatus = Literal["strong", "medium", "weak", "none", "unknown"]


class PixhawkTelemetrySample(BaseModel):
    """Single unit-normalized Pixhawk telemetry sample sent by the logger."""

    session_id: str = Field(min_length=1, max_length=128, pattern=r"^[A-Za-z0-9_.-]+$")
    timestamp: str | None = None
    elapsed_s: float | None = Field(default=None, ge=0.0)
    source: str = Field(default="pixhawk_logger", max_length=64)

    # System & Heartbeat
    armed: bool = False
    flight_mode: str | None = Field(default=None, max_length=32)
    system_status: int | None = None
    system_load_pct: float | None = None
    drop_rate_comm: float | None = None
    errors_comm: int | None = None
    vcc_v: float | None = None
    vservo_v: float | None = None
    mcu_temp_c: float | None = None
    freemem_bytes: int | None = None

    # Battery (Pixhawk only)
    battery_percentage: float | None = None
    battery_voltage_v: float | None = None
    battery_current_a: float | None = None
    battery_mah_consumed: float | None = None

    # Signal (telemetry radio and RC link kept separate)
    radio_rssi: int | None = None
    radio_remrssi: int | None = None
    radio_rxerrors: int | None = None
    radio_noise: int | None = None
    radio_remnoise: int | None = None
    rc_rssi: int | None = None

    # Position & Home
    latitude: float | None = None
    longitude: float | None = None
    altitude_msl_m: float | None = None
    altitude_relative_m: float | None = None
    heading_deg: float | None = None
    gps_fix_type: int | None = None
    satellites_visible: int | None = None
    gps_hdop_m: float | None = None
    gps_vdop_m: float | None = None
    home_latitude: float | None = None
    home_longitude: float | None = None
    home_altitude_m: float | None = None

    # Speed, Nav, Wind, Baro
    groundspeed_ms: float | None = None
    airspeed_ms: float | None = None
    climb_rate_ms: float | None = None
    throttle_pct: float | None = None
    vx_ms: float | None = None
    vy_ms: float | None = None
    vz_ms: float | None = None
    wp_dist_m: float | None = None
    wind_direction_deg: float | None = None
    wind_speed_ms: float | None = None
    press_abs_hpa: float | None = None
    baro_temp_c: float | None = None

    # Attitude, IMU, Vibration, EKF
    pitch_rad: float | None = None
    roll_rad: float | None = None
    yaw_rad: float | None = None
    pitchspeed_rads: float | None = None
    rollspeed_rads: float | None = None
    yawspeed_rads: float | None = None
    vibration_x: float | None = None
    vibration_y: float | None = None
    vibration_z: float | None = None
    clipping_0: int | None = None
    clipping_1: int | None = None
    clipping_2: int | None = None
    ekf_flags: int | None = None

    # Servos, RC, Mission, Fence, Events
    servo_outputs: list[int] | None = Field(default=None, max_length=16)
    rc_channels: list[int] | None = Field(default=None, max_length=16)
    mission_seq: int | None = None
    fence_breach_count: int | None = None
    fence_breach_status: int | None = None
    statustext: str | None = Field(default=None, max_length=2000)


class TelemetryBatchRequest(BaseModel):
    """Batch upload of normalized Pixhawk telemetry samples (for replay)."""

    samples: list[PixhawkTelemetrySample] = Field(min_length=1, max_length=5000)


class DerivedTelemetry(BaseModel):
    """Derived metrics computed by the backend from Pixhawk telemetry."""

    average_speed_ms: float | None = None
    peak_speed_ms: float | None = None
    lowest_moving_speed_ms: float | None = None
    distance_from_home_m: float | None = None
    distance_traveled_m: float = 0.0
    home_latitude: float | None = None
    home_longitude: float | None = None
    radio_rssi_dbm: float | None = None
    radio_signal_status: SignalStatus = "unknown"
    rc_rssi_pct: float | None = None
    rc_signal_status: SignalStatus = "unknown"
    battery_estimated_minutes_left: float | None = None


class TelemetryIngestResponse(BaseModel):
    """Response from POST /api/telemetry."""

    status: str = "ok"
    session_id: str
    accepted: int
    latest_derived: DerivedTelemetry
