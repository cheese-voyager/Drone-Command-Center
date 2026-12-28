"""Deteksi & penyimpanan event penerbangan ber-GPS ke `events.json` (backup) dan MongoDB."""
from __future__ import annotations

import json
import threading
import time
from collections import deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pydantic import ValidationError

from app.core.constants import (
    LOW_BATTERY_CRITICAL_PERCENT,
    LOW_BATTERY_WARNING_PERCENT,
    MAX_EVENT_HISTORY,
)
from app.core.logger import get_logger
from app.db.log_service import LogService, parse_utc_timestamp
from app.schemas.drop import DropRecord, is_valid_geo
from app.schemas.event import FlightEvent, FlightEventCreateRequest, FlightEventType
from app.schemas.status import DroneStatus
from app.schemas.telemetry import PixhawkTelemetrySample
from app.services.config_store import atomic_write_json, backup_corrupt
from app.services.drone_service import DroneService

log = get_logger("events")

_TAKEOFF_ALT_M = 1.5
_LANDING_ALT_M = 0.5
_BATTERY_RESET_HYSTERESIS = 5.0
_FAILSAFE_KEYWORDS = ("failsafe", "ekf failsafe", "battery failsafe", "radio failsafe", "fence")
_RTL_MODES = frozenset({"RTL", "SMART_RTL"})


class EventHistory:
    """Backup lokal `events.json` supaya riwayat event tidak hilang saat MongoDB offline/restart."""

    def __init__(self, path: Path, max_records: int = MAX_EVENT_HISTORY):
        self.path = Path(path)
        self._max = max_records
        self._lock = threading.Lock()
        self._records: list[FlightEvent] = self._load()

    def _load(self) -> list[FlightEvent]:
        if not self.path.exists():
            atomic_write_json(self.path, [])
            return []
        try:
            with open(self.path, encoding="utf-8") as f:
                raw = json.load(f)
            if not isinstance(raw, list):
                raise ValueError("isi events.json bukan list")
        except (OSError, ValueError) as exc:
            log.error("events.json rusak (%s). Dibackup, riwayat dikosongkan.", exc)
            backup_corrupt(self.path)
            atomic_write_json(self.path, [])
            return []

        records: list[FlightEvent] = []
        for item in raw:
            try:
                records.append(FlightEvent(**item))
            except (ValidationError, TypeError):
                log.warning("Entri events.json dilewati karena tidak valid: %r", item)
        return records[-self._max :]

    def add_many(self, events: list[FlightEvent]) -> list[FlightEvent]:
        if not events:
            return []
        with self._lock:
            self._records.extend(events)
            self._records = self._records[-self._max :]
            atomic_write_json(
                self.path, [e.model_dump(mode="json") for e in self._records]
            )
        return events

    def add(self, event: FlightEvent) -> FlightEvent:
        self.add_many([event])
        return event

    def list(
        self,
        *,
        event_type: str | None = None,
        session_id: str | None = None,
        limit: int = 200,
    ) -> list[FlightEvent]:
        with self._lock:
            items = list(self._records)
        if event_type:
            items = [e for e in items if e.type == event_type]
        if session_id:
            items = [e for e in items if e.session_id == session_id]
        items.reverse()  # terbaru lebih dulu
        return items[: max(1, limit)]


@dataclass
class _DetectorState:
    in_air: bool = False
    last_armed: bool | None = None
    last_mode: str | None = None
    warn_fired: bool = False
    crit_fired: bool = False
    last_reached_wp: int | None = None
    last_logger_wp: int | None = None
    last_fence_breach_count: int = 0
    seen_failsafe_texts: deque[str] = field(default_factory=lambda: deque(maxlen=50))


class EventService:
    """Mendeteksi event penerbangan ber-GPS, menyimpan ke `events.json`, & meneruskan ke MongoDB."""

    def __init__(
        self,
        history: EventHistory,
        drone: DroneService | None = None,
        logs: LogService | None = None,
        *,
        drone_id: str = "drone1",
        low_battery_warning_pct: float = LOW_BATTERY_WARNING_PERCENT,
        low_battery_critical_pct: float = LOW_BATTERY_CRITICAL_PERCENT,
    ):
        self._history = history
        self._drone = drone
        self._logs = logs
        self._drone_id = drone_id
        self._warn_pct = low_battery_warning_pct
        self._crit_pct = low_battery_critical_pct
        self._lock = threading.Lock()
        self._states: dict[str, _DetectorState] = {}

    def _state_for(self, key: str) -> _DetectorState:
        state = self._states.get(key)
        if state is None:
            if len(self._states) >= 256:
                self._states.pop(next(iter(self._states)))
            state = _DetectorState()
            self._states[key] = state
        return state

    def list(
        self,
        *,
        event_type: str | None = None,
        session_id: str | None = None,
        limit: int = 200,
    ) -> list[FlightEvent]:
        return self._history.list(event_type=event_type, session_id=session_id, limit=limit)

    def record(
        self,
        event_type: FlightEventType,
        *,
        lat: float | None = None,
        lon: float | None = None,
        alt: float | None = None,
        gps_fix: bool | None = None,
        ts: datetime | None = None,
        unix_time: float | None = None,
        session_id: str | None = None,
        data: dict[str, Any] | None = None,
        persist_mongo: bool = True,
    ) -> FlightEvent:
        now_ts = ts or (
            datetime.fromtimestamp(unix_time, tz=timezone.utc)
            if unix_time is not None
            else datetime.now(timezone.utc)
        )
        now_unix = unix_time if unix_time is not None else now_ts.timestamp()
        resolved_session = session_id or (
            self._logs.active_session_id if self._logs is not None else None
        )
        ev = FlightEvent(
            type=event_type,
            time=now_unix,
            ts=now_ts,
            drone_id=self._drone_id,
            session_id=resolved_session,
            lat=lat,
            lon=lon,
            alt=alt,
            gps_fix=gps_fix,
            data=data or {},
        )
        self._history.add(ev)
        if persist_mongo:
            self._persist_to_mongo(ev)
        return ev

    def ingest_external(self, req: FlightEventCreateRequest) -> FlightEvent:
        """Catat event dari HTTP `POST /events`. Isi GPS dari DroneService bila tidak dikirim."""
        lat, lon, alt, gps_fix = req.lat, req.lon, req.alt, req.gps_fix
        if lat is None and lon is None and gps_fix is None and self._drone is not None:
            snap = self._drone.get_status()
            if snap.connected:
                has_fix = is_valid_geo(snap.lat, snap.lon) and (
                    snap.gps_fix is None or snap.gps_fix >= 2
                )
                lat = snap.lat if has_fix else None
                lon = snap.lon if has_fix else None
                if alt is None:
                    alt = snap.alt
                gps_fix = has_fix

        ts: datetime | None = None
        if req.timestamp is not None:
            ts = parse_utc_timestamp(req.timestamp)
        elif req.time is not None:
            ts = datetime.fromtimestamp(req.time, tz=timezone.utc)

        return self.record(
            req.type,
            lat=lat,
            lon=lon,
            alt=alt,
            gps_fix=gps_fix,
            ts=ts,
            unix_time=req.time,
            session_id=req.session_id,
            data=req.data,
            persist_mongo=True,
        )

    def on_drop(self, record: DropRecord) -> None:
        """Listener `DropService`: backup `drop` ke `events.json` (Mongo ditulis LogService)."""
        ts = datetime.fromtimestamp(record.time, tz=timezone.utc)
        self.record(
            "drop",
            lat=record.lat,
            lon=record.lon,
            alt=record.alt,
            gps_fix=record.gps_fix,
            ts=ts,
            unix_time=record.time,
            session_id=record.session_id,
            data={
                "thrust": record.thrust,
                "duration": record.duration,
                "seeds_remaining": record.seeds_remaining,
            },
            persist_mongo=False,  # drop_logs sudah ditulis oleh LogService.on_drop
        )

    def observe_status(self, status: DroneStatus) -> list[FlightEvent]:
        """Evaluasi perubahan `DroneStatus` live MAVLink untuk mendeteksi event penerbangan."""
        if not status.connected:
            return []
        has_fix = is_valid_geo(status.lat, status.lon) and (
            status.gps_fix is None or status.gps_fix >= 2
        )
        lat = status.lat if has_fix else None
        lon = status.lon if has_fix else None
        batt_pct = status.power.remaining_percent
        if batt_pct is None and status.battery.avg_current is not None:
            batt_pct = status.battery.remaining_percent

        failsafe_texts = [
            m.text
            for m in status.messages
            if any(k in m.text.lower() for k in _FAILSAFE_KEYWORDS)
        ]
        sid = self._logs.active_session_id if self._logs is not None else None
        return self._evaluate(
            state_key="__live__",
            session_id=sid,
            ts=status.time.utc,
            armed=status.armed,
            mode=status.mode,
            lat=lat,
            lon=lon,
            alt=status.alt,
            speed=status.speed,
            gps_fix=has_fix,
            battery_percent=batt_pct,
            voltage=status.voltage,
            reached_wp=status.mission.reached_wp,
            logger_mission_seq=None,
            failsafe_texts=failsafe_texts,
            fence_breach_count=None,
            fence_breach_status=None,
            # STATUSTEXT sudah masuk via LogService.ingest_status_once
            persist_failsafe_to_mongo=False,
        )

    def observe_telemetry_sample(
        self,
        sample: PixhawkTelemetrySample,
        normalized: dict[str, Any],
        *,
        ts: datetime,
    ) -> list[FlightEvent]:
        """Evaluasi satu sampel `POST /api/telemetry` dari logger Pixhawk."""
        fix_raw = normalized.get("gps_fix_type")
        has_fix = is_valid_geo(normalized.get("latitude"), normalized.get("longitude")) and (
            fix_raw is None or int(fix_raw) >= 2
        )
        lat = normalized.get("latitude") if has_fix else None
        lon = normalized.get("longitude") if has_fix else None
        alt = (
            normalized.get("altitude_relative_m")
            if normalized.get("altitude_relative_m") is not None
            else normalized.get("altitude_msl_m")
        )
        text = (normalized.get("statustext") or "").strip()
        failsafe_texts = (
            [text] if text and any(k in text.lower() for k in _FAILSAFE_KEYWORDS) else []
        )
        return self._evaluate(
            state_key=f"session:{sample.session_id}",
            session_id=sample.session_id,
            ts=ts,
            armed=bool(normalized.get("armed", False)),
            mode=normalized.get("flight_mode"),
            lat=lat,
            lon=lon,
            alt=alt,
            speed=normalized.get("groundspeed_ms"),
            gps_fix=has_fix,
            battery_percent=normalized.get("battery_percentage"),
            voltage=normalized.get("battery_voltage_v"),
            reached_wp=None,
            logger_mission_seq=normalized.get("mission_seq"),
            failsafe_texts=failsafe_texts,
            fence_breach_count=normalized.get("fence_breach_count"),
            fence_breach_status=normalized.get("fence_breach_status"),
            persist_failsafe_to_mongo=True,
        )

    def _evaluate(
        self,
        *,
        state_key: str,
        session_id: str | None,
        ts: datetime,
        armed: bool,
        mode: str | None,
        lat: float | None,
        lon: float | None,
        alt: float | None,
        speed: float | None,
        gps_fix: bool,
        battery_percent: float | None,
        voltage: float | None,
        reached_wp: int | None,
        logger_mission_seq: int | None,
        failsafe_texts: list[str],
        fence_breach_count: int | None,
        fence_breach_status: int | None,
        persist_failsafe_to_mongo: bool,
    ) -> list[FlightEvent]:
        pending: list[tuple[FlightEventType, dict[str, Any], bool]] = []
        mode_upper = mode.upper() if mode else None

        with self._lock:
            st = self._state_for(state_key)

            # 1. Takeoff & Landing
            if armed and not st.in_air and alt is not None and alt >= _TAKEOFF_ALT_M:
                st.in_air = True
                pending.append(("takeoff", {"mode": mode, "alt_m": round(alt, 2)}, True))
            elif st.in_air:
                disarmed = st.last_armed is True and not armed
                landed_low = (
                    mode_upper in ("LAND", "RTL", "SMART_RTL")
                    and alt is not None
                    and alt <= _LANDING_ALT_M
                    and (speed is None or speed <= 0.5)
                    and not armed
                )
                if disarmed or not armed or landed_low:
                    st.in_air = False
                    pending.append(
                        (
                            "landing",
                            {
                                "mode": mode,
                                "armed": armed,
                                "alt_m": round(alt, 2) if alt is not None else None,
                            },
                            True,
                        )
                    )

            # 2. RTL transition
            if (
                mode_upper in _RTL_MODES
                and (st.last_mode is None or st.last_mode.upper() not in _RTL_MODES)
                and st.last_mode is not None
            ):
                pending.append(
                    ("rtl", {"mode": mode, "previous_mode": st.last_mode}, True)
                )

            st.last_armed = armed
            if mode is not None:
                st.last_mode = mode

            # 3. Low battery (35% warning, 25% critical)
            if battery_percent is not None and 0.0 <= battery_percent <= 100.0:
                if battery_percent > self._warn_pct + _BATTERY_RESET_HYSTERESIS:
                    st.warn_fired = False
                    st.crit_fired = False
                if battery_percent <= self._warn_pct and not st.warn_fired:
                    st.warn_fired = True
                    if battery_percent > self._crit_pct:
                        pending.append(
                            (
                                "low_battery",
                                {
                                    "level": "warning",
                                    "threshold_percent": self._warn_pct,
                                    "battery_percent": round(battery_percent, 2),
                                    "voltage": voltage,
                                },
                                True,
                            )
                        )
                if battery_percent <= self._crit_pct and not st.crit_fired:
                    st.crit_fired = True
                    pending.append(
                        (
                            "low_battery",
                            {
                                "level": "critical",
                                "threshold_percent": self._crit_pct,
                                "battery_percent": round(battery_percent, 2),
                                "voltage": voltage,
                            },
                            True,
                        )
                    )

            # 4. Mission waypoint reached
            if reached_wp is not None and reached_wp != st.last_reached_wp:
                st.last_reached_wp = reached_wp
                pending.append(("waypoint_reached", {"seq": int(reached_wp)}, True))
            elif logger_mission_seq is not None:
                seq = int(logger_mission_seq)
                if (
                    st.last_logger_wp is not None
                    and seq > st.last_logger_wp
                    and armed
                    and mode_upper == "AUTO"
                ):
                    pending.append(
                        ("waypoint_reached", {"seq": st.last_logger_wp, "next_seq": seq}, True)
                    )
                st.last_logger_wp = seq

            # 5. Failsafe (STATUSTEXT keywords + fence breach)
            for text in failsafe_texts:
                if text not in st.seen_failsafe_texts:
                    st.seen_failsafe_texts.append(text)
                    pending.append(
                        ("failsafe", {"text": text}, persist_failsafe_to_mongo)
                    )

            if (
                fence_breach_count is not None
                and int(fence_breach_count) > st.last_fence_breach_count
            ):
                st.last_fence_breach_count = int(fence_breach_count)
                pending.append(
                    (
                        "failsafe",
                        {
                            "reason": "fence_breach",
                            "breach_count": int(fence_breach_count),
                            "breach_status": fence_breach_status,
                        },
                        True,
                    )
                )

        if not pending:
            return []

        unix_t = ts.timestamp() if ts else time.time()
        emitted: list[FlightEvent] = []
        for ev_type, payload, to_mongo in pending:
            ev = FlightEvent(
                type=ev_type,
                time=unix_t,
                ts=ts,
                drone_id=self._drone_id,
                session_id=session_id,
                lat=lat,
                lon=lon,
                alt=alt,
                gps_fix=gps_fix,
                data=payload,
            )
            emitted.append(ev)
            if to_mongo:
                self._persist_to_mongo(ev)

        self._history.add_many(emitted)
        return emitted

    def _persist_to_mongo(self, ev: FlightEvent) -> None:
        if self._logs is None or not self._logs.enabled:
            return
        if ev.type == "low_battery":
            level = ev.data.get("level", "warning")
            self._logs.record_battery_seed_event(
                event_type=f"low_battery_{level}",
                channel="telemetry",
                details=ev.data,
                ts=ev.ts,
                session_id=ev.session_id,
                lat=ev.lat,
                lon=ev.lon,
                alt=ev.alt,
                gps_fix=ev.gps_fix,
            )
            return

        if ev.type == "drop":
            record = DropRecord(
                time=ev.time,
                lat=ev.lat,
                lon=ev.lon,
                alt=ev.alt,
                gps_fix=ev.gps_fix,
                thrust=float(ev.data.get("thrust", 0.0)),
                duration=float(ev.data.get("duration", 0.0)),
                seeds_remaining=ev.data.get("seeds_remaining"),
                session_id=ev.session_id,
            )
            self._logs.on_drop(record)
            return

        is_fs = ev.type in ("failsafe", "fence_breach")
        severity = 4 if is_fs else (5 if ev.type == "rtl" else 6)
        text = self._describe_event(ev)
        self._logs.record_mavlink_event(
            event_type=ev.type,
            text=text,
            severity=severity,
            ts=ev.ts,
            session_id=ev.session_id,
            is_failsafe=is_fs,
            lat=ev.lat,
            lon=ev.lon,
            alt=ev.alt,
            gps_fix=ev.gps_fix,
            data=ev.data,
        )

    @staticmethod
    def _describe_event(ev: FlightEvent) -> str:
        if "text" in ev.data and ev.data["text"]:
            return str(ev.data["text"])
        if ev.type == "takeoff":
            return f"Takeoff detected (alt={ev.data.get('alt_m')}m, mode={ev.data.get('mode')})"
        if ev.type == "landing":
            return f"Landing completed (mode={ev.data.get('mode')})"
        if ev.type == "rtl":
            return f"Flight mode changed to {ev.data.get('mode', 'RTL')}"
        if ev.type == "waypoint_reached":
            return f"Mission waypoint #{ev.data.get('seq')} reached"
        if ev.type == "arm_state_changed":
            return "Armed" if ev.data.get("armed") else "Disarmed"
        if ev.type == "flight_mode_changed":
            return f"Flight mode changed to {ev.data.get('mode')}"
        return f"Flight event: {ev.type}"
