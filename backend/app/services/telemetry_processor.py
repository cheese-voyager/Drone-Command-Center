"""Stateful per-session processor for Pixhawk telemetry normalization & derived metrics."""
import math
import threading
from dataclasses import dataclass, field
from typing import Any

from app.core.config import Settings
from app.core.constants import SYS_STATUS_VOLTAGE_UNKNOWN
from app.schemas.telemetry import DerivedTelemetry, PixhawkTelemetrySample, SignalStatus

_EARTH_RADIUS_M = 6_371_000.0
_MAVLINK_RSSI_INVALID = 255
_MAVLINK_UINT16_INVALID_SCALED = 655.35  # 65535 * 0.01 (hdg, eph, epv)
_MAVLINK_VOLTAGE_INVALID_V = SYS_STATUS_VOLTAGE_UNKNOWN / 1000.0
_MAX_SESSIONS = 256


def _is_valid_coords(lat: float | None, lon: float | None) -> bool:
    return (
        lat is not None
        and lon is not None
        and math.isfinite(lat)
        and math.isfinite(lon)
        and -90.0 <= lat <= 90.0
        and -180.0 <= lon <= 180.0
        and not (lat == 0.0 and lon == 0.0)
    )


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Horizontal distance in meters between two WGS84 coordinates."""
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2.0) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2.0) ** 2
    )
    a = min(1.0, max(0.0, a))
    return _EARTH_RADIUS_M * 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


def sik_rssi_to_dbm(rssi: int | None) -> float | None:
    """Convert SiK RADIO_STATUS.rssi (0-254) to approximate dBm; 255/invalid -> None."""
    if rssi is None or rssi < 0 or rssi >= _MAVLINK_RSSI_INVALID:
        return None
    return round(rssi / 1.9 - 127.0, 1)


def classify_radio_dbm(dbm: float | None, settings: Settings) -> SignalStatus:
    if dbm is None:
        return "unknown"
    if dbm >= settings.radio_rssi_strong_dbm:
        return "strong"
    if dbm >= settings.radio_rssi_medium_dbm:
        return "medium"
    if dbm >= settings.radio_rssi_weak_dbm:
        return "weak"
    return "none"


def classify_rc_rssi(rssi: int | None) -> tuple[float | None, SignalStatus]:
    """Convert RC_CHANNELS.rssi (0-254) to % and status; 255/invalid -> (None, 'unknown')."""
    if rssi is None or rssi < 0 or rssi >= _MAVLINK_RSSI_INVALID:
        return None, "unknown"
    pct = round(min(rssi / 254.0 * 100.0, 100.0), 1)
    if pct <= 0.0:
        return 0.0, "none"
    if pct >= 70.0:
        return pct, "strong"
    if pct >= 40.0:
        return pct, "medium"
    return pct, "weak"


@dataclass
class _SessionState:
    start_time: str | None = None
    end_time: str | None = None
    sample_count: int = 0
    latest_elapsed_s: float | None = None
    flight_modes: list[str] = field(default_factory=list)
    last_armed: bool | None = None
    last_mode: str | None = None
    last_fence_breach_count: int = 0

    # Speed tracking
    all_speed_sum: float = 0.0
    all_speed_count: int = 0
    armed_speed_sum: float = 0.0
    armed_speed_count: int = 0
    peak_speed_ms: float | None = None
    lowest_moving_speed_ms: float | None = None

    # Position & home (preserved across FC reboots)
    home_lat: float | None = None
    home_lon: float | None = None
    prev_lat: float | None = None
    prev_lon: float | None = None
    distance_traveled_m: float = 0.0
    max_alt_m: float | None = None

    # Battery drain baseline
    first_batt_pct: float | None = None
    first_batt_elapsed_s: float | None = None
    battery_start_pct: float | None = None


class TelemetryProcessor:
    """Computes derived metrics and session summaries from normalized Pixhawk samples."""

    def __init__(self, settings: Settings):
        self._settings = settings
        self._lock = threading.Lock()
        self._sessions: dict[str, _SessionState] = {}

    def process(
        self, sample: PixhawkTelemetrySample
    ) -> tuple[
        dict[str, Any],
        DerivedTelemetry,
        dict[str, Any],
        list[tuple[str, dict[str, Any]]],
        float | None,
    ]:
        """Process one sample.

        Returns:
            (normalized_dict, derived, session_summary, events, elapsed_s)
        """
        normalized = self._normalize_sample(sample)
        elapsed = (
            sample.elapsed_s
            if sample.elapsed_s is not None and math.isfinite(sample.elapsed_s)
            else None
        )
        events: list[tuple[str, dict[str, Any]]] = []

        with self._lock:
            state = self._sessions.get(sample.session_id)
            if state is None:
                if len(self._sessions) >= _MAX_SESSIONS:
                    self._sessions.pop(next(iter(self._sessions)))
                state = _SessionState()
                self._sessions[sample.session_id] = state
            state.sample_count += 1
            if sample.timestamp:
                if state.start_time is None:
                    state.start_time = sample.timestamp
                state.end_time = sample.timestamp
            if elapsed is not None:
                state.latest_elapsed_s = elapsed

            # Discrete events
            if state.last_armed is not None and sample.armed != state.last_armed:
                events.append(("arm_state_changed", {"armed": sample.armed}))
            state.last_armed = sample.armed

            if sample.flight_mode:
                if sample.flight_mode not in state.flight_modes:
                    state.flight_modes.append(sample.flight_mode)
                if state.last_mode is not None and sample.flight_mode != state.last_mode:
                    events.append(("flight_mode_changed", {"mode": sample.flight_mode}))
                state.last_mode = sample.flight_mode

            if sample.statustext:
                events.append(("statustext", {"text": sample.statustext}))

            if (
                sample.fence_breach_count is not None
                and sample.fence_breach_count > state.last_fence_breach_count
            ):
                events.append(
                    (
                        "fence_breach",
                        {
                            "breach_count": sample.fence_breach_count,
                            "breach_status": sample.fence_breach_status,
                        },
                    )
                )
                state.last_fence_breach_count = sample.fence_breach_count

            # Speed metrics
            speed = normalized["groundspeed_ms"]
            if speed is not None and speed >= 0.0:
                state.all_speed_sum += speed
                state.all_speed_count += 1
                state.peak_speed_ms = (
                    speed if state.peak_speed_ms is None else max(state.peak_speed_ms, speed)
                )
                if sample.armed:
                    state.armed_speed_sum += speed
                    state.armed_speed_count += 1
                    if speed > self._settings.telemetry_moving_speed_threshold_ms:
                        state.lowest_moving_speed_ms = (
                            speed
                            if state.lowest_moving_speed_ms is None
                            else min(state.lowest_moving_speed_ms, speed)
                        )

            avg_speed: float | None = None
            if state.armed_speed_count > 0:
                avg_speed = round(state.armed_speed_sum / state.armed_speed_count, 3)
            elif state.all_speed_count > 0:
                avg_speed = round(state.all_speed_sum / state.all_speed_count, 3)

            # Home preservation & distance metrics
            if state.home_lat is None and _is_valid_coords(
                normalized["home_latitude"], normalized["home_longitude"]
            ):
                state.home_lat = normalized["home_latitude"]
                state.home_lon = normalized["home_longitude"]

            lat = normalized["latitude"]
            lon = normalized["longitude"]
            alt_rel = normalized["altitude_relative_m"]
            if alt_rel is not None:
                state.max_alt_m = (
                    alt_rel if state.max_alt_m is None else max(state.max_alt_m, alt_rel)
                )
            dist_from_home: float | None = None
            if _is_valid_coords(lat, lon):
                if state.home_lat is not None and state.home_lon is not None:
                    dist_from_home = round(
                        haversine_m(state.home_lat, state.home_lon, lat, lon), 2
                    )
                if state.prev_lat is not None and state.prev_lon is not None:
                    state.distance_traveled_m += haversine_m(
                        state.prev_lat, state.prev_lon, lat, lon
                    )
                state.prev_lat = lat
                state.prev_lon = lon

            # Signal metrics (telemetry radio vs RC link kept separate)
            radio_dbm = sik_rssi_to_dbm(normalized["radio_rssi"])
            radio_status = classify_radio_dbm(radio_dbm, self._settings)
            rc_pct, rc_status = classify_rc_rssi(normalized["rc_rssi"])

            # Rough battery prediction from Pixhawk battery_percentage drain rate
            est_minutes: float | None = None
            batt_pct = normalized["battery_percentage"]
            if batt_pct is not None and state.battery_start_pct is None:
                state.battery_start_pct = batt_pct
            if batt_pct is not None and elapsed is not None:
                if state.first_batt_pct is None or (
                    state.first_batt_elapsed_s is not None
                    and elapsed < state.first_batt_elapsed_s
                ):
                    state.first_batt_pct = batt_pct
                    state.first_batt_elapsed_s = elapsed
                elif state.first_batt_elapsed_s is not None:
                    batt_used = state.first_batt_pct - batt_pct
                    dt = elapsed - state.first_batt_elapsed_s
                    if batt_used > 0.0 and dt >= 10.0:
                        rate_per_sec = batt_used / dt
                        est_minutes = round((batt_pct / rate_per_sec) / 60.0, 1)

            derived = DerivedTelemetry(
                average_speed_ms=avg_speed,
                peak_speed_ms=(
                    round(state.peak_speed_ms, 3) if state.peak_speed_ms is not None else None
                ),
                lowest_moving_speed_ms=(
                    round(state.lowest_moving_speed_ms, 3)
                    if state.lowest_moving_speed_ms is not None
                    else None
                ),
                distance_from_home_m=dist_from_home,
                distance_traveled_m=round(state.distance_traveled_m, 2),
                home_latitude=state.home_lat,
                home_longitude=state.home_lon,
                radio_rssi_dbm=radio_dbm,
                radio_signal_status=radio_status,
                rc_rssi_pct=rc_pct,
                rc_signal_status=rc_status,
                battery_estimated_minutes_left=est_minutes,
            )

            summary = {
                "start_time": state.start_time,
                "end_time": state.end_time,
                "sample_count": state.sample_count,
                "armed_sample_count": state.armed_speed_count,
                "duration_s": state.latest_elapsed_s,
                "flight_modes": list(state.flight_modes),
                "home_latitude": state.home_lat,
                "home_longitude": state.home_lon,
                "average_speed_ms": derived.average_speed_ms,
                "peak_speed_ms": derived.peak_speed_ms,
                "lowest_moving_speed_ms": derived.lowest_moving_speed_ms,
                "distance_traveled_m": derived.distance_traveled_m,
                "max_alt_m": round(state.max_alt_m, 2) if state.max_alt_m is not None else None,
                "battery_start_percentage": state.battery_start_pct,
                "latest_battery_percentage": batt_pct,
                "latest_battery_voltage_v": normalized["battery_voltage_v"],
                "latest_radio_rssi_dbm": radio_dbm,
            }

        return normalized, derived, summary, events, elapsed

    @staticmethod
    def _normalize_sample(sample: PixhawkTelemetrySample) -> dict[str, Any]:
        """Sanitize invalid Pixhawk sentinel values (-1, 255, non-finite, (0,0) GPS) to None."""
        d = sample.model_dump(exclude={"session_id", "source", "timestamp", "elapsed_s"})
        for key, value in d.items():
            if isinstance(value, float) and not math.isfinite(value):
                d[key] = None
        if d["battery_percentage"] is not None and not (0.0 <= d["battery_percentage"] <= 100.0):
            d["battery_percentage"] = None
        if d["battery_voltage_v"] is not None and (
            d["battery_voltage_v"] <= 0 or d["battery_voltage_v"] >= _MAVLINK_VOLTAGE_INVALID_V
        ):
            d["battery_voltage_v"] = None
        if d["battery_current_a"] is not None and d["battery_current_a"] < 0:
            d["battery_current_a"] = None
        if d["battery_mah_consumed"] is not None and d["battery_mah_consumed"] < 0:
            d["battery_mah_consumed"] = None
        if d["heading_deg"] is not None and not (0.0 <= d["heading_deg"] <= 360.0):
            d["heading_deg"] = None
        for dop_key in ("gps_hdop_m", "gps_vdop_m"):
            if d[dop_key] is not None and (
                d[dop_key] < 0 or d[dop_key] >= _MAVLINK_UINT16_INVALID_SCALED
            ):
                d[dop_key] = None
        for rssi_key in ("radio_rssi", "radio_remrssi", "rc_rssi"):
            if d[rssi_key] is not None and (
                d[rssi_key] < 0 or d[rssi_key] >= _MAVLINK_RSSI_INVALID
            ):
                d[rssi_key] = None
        if not _is_valid_coords(d["latitude"], d["longitude"]):
            d["latitude"] = None
            d["longitude"] = None
        if not _is_valid_coords(d["home_latitude"], d["home_longitude"]):
            d["home_latitude"] = None
            d["home_longitude"] = None
        return d
