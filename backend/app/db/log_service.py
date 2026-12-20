"""Pencatat log non-blocking ke MongoDB lewat queue in-memory dan worker thread."""
from __future__ import annotations

import logging
import math
import queue
import threading
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Any

from pymongo import UpdateOne

from app.core.logger import ROOT_LOGGER_NAME, get_logger
from app.db.client import (
    COL_BATTERY_SEED,
    COL_COMMAND_LOGS,
    COL_DROP_LOGS,
    COL_FLIGHT_SESSIONS,
    COL_MAVLINK_EVENTS,
    COL_SYSTEM_LOGS,
    COL_TELEMETRY,
    MongoDatabase,
)
from app.db.session_tracker import FlightSessionTracker
from app.schemas.drop import DropRecord
from app.schemas.status import DroneStatus

if TYPE_CHECKING:
    from app.services.drone_service import DroneService

log = get_logger("db.log_service")

_SEVERITY_LABELS = {
    0: "EMERGENCY",
    1: "ALERT",
    2: "CRITICAL",
    3: "ERROR",
    4: "WARNING",
    5: "NOTICE",
    6: "INFO",
    7: "DEBUG",
}
_FAILSAFE_TERMS = ("failsafe", "prearm", "pre-arm")
_MAX_QUEUE_ITEMS = 2000
_BATCH_LIMIT = 100


def _valid_geo(lat: float | None, lon: float | None) -> bool:
    return (
        lat is not None
        and lon is not None
        and math.isfinite(lat)
        and math.isfinite(lon)
        and not (lat == 0.0 and lon == 0.0)
    )


def build_telemetry_doc(
    status: DroneStatus, drone_id: str, session_id: str | None
) -> dict[str, Any]:
    """Ringkas `DroneStatus` menjadi dokumen Time Series `telemetry_logs`."""
    vibration = None
    if any(
        v is not None
        for v in (status.health.vibration_x, status.health.vibration_y, status.health.vibration_z)
    ):
        vibration = {
            "x": status.health.vibration_x,
            "y": status.health.vibration_y,
            "z": status.health.vibration_z,
        }

    return {
        "ts": status.time.utc,
        "meta": {"drone_id": drone_id, "session_id": session_id},
        "lat": status.lat,
        "lon": status.lon,
        "alt": status.alt,
        "speed": status.speed,
        "heading_deg": status.nav.heading_deg if status.nav.heading_deg is not None else status.yaw,
        "pitch": status.pitch,
        "roll": status.roll,
        "voltage": status.voltage,
        "current": status.current,
        "battery_percent": status.battery.remaining_percent,
        "battery_remaining_mah": status.battery.remaining_mah,
        "seed_remaining": status.seed.remaining,
        "gps_fix": status.gps_fix,
        "satellites": status.satellites,
        "hdop": status.gps.hdop,
        "ekf_ok": status.health.ekf_ok,
        "rssi": status.link.rssi,
        "vibration": vibration,
        "motors_pwm": [m.pwm for m in status.motors] if status.motors else None,
        "mode": status.mode,
        "armed": status.armed,
    }


def build_drop_doc(
    record: DropRecord,
    drone_id: str,
    session_id: str | None,
    *,
    alt: float | None = None,
    seeds_consumed: int = 1,
    source: str = "api",
    request_id: str | None = None,
    ack_result: str | None = None,
) -> dict[str, Any]:
    """Buat dokumen `drop_logs` tanpa field `location` bila koordinat null."""
    ts = datetime.fromtimestamp(record.time, tz=timezone.utc)
    doc: dict[str, Any] = {
        "drone_id": drone_id,
        "flight_session_id": session_id,
        "ts": ts,
        "time": record.time,
        "lat": record.lat,
        "lon": record.lon,
        "alt": alt,
        "thrust": record.thrust,
        "duration": record.duration,
        "seeds_consumed": seeds_consumed,
        "source": source,
        "request_id": request_id,
        "ack_result": ack_result,
    }
    if _valid_geo(record.lat, record.lon):
        doc["location"] = {"type": "Point", "coordinates": [record.lon, record.lat]}
    return doc


class _SystemLogHandler(logging.Handler):
    """Tangkap log WARNING/ERROR aplikasi untuk disimpan ke `system_logs`."""

    def __init__(self, sink: LogService):
        super().__init__(level=logging.WARNING)
        self._sink = sink

    def emit(self, record: logging.LogRecord) -> None:
        # Hindari rekursi kalau logger `seeder.db.*` sendiri yang mencatat warning
        if record.name.startswith(f"{ROOT_LOGGER_NAME}.db"):
            return
        try:
            self._sink.record_system_log(
                level=record.levelname,
                logger_name=record.name,
                message=record.getMessage(),
            )
        except Exception:
            pass


class LogService:
    """Mengantrekan dan menulis log telemetri, sesi, drop, command, & event ke MongoDB."""

    def __init__(
        self,
        db: MongoDatabase,
        drone: DroneService | None = None,
        *,
        drone_id: str = "drone1",
        enabled: bool = False,
        sample_interval_s: float = 1.0,
        flush_interval_s: float = 2.0,
        seeds_per_drop: int = 1,
        session_idle_timeout_s: float = 60.0,
        session_min_duration_s: float = 5.0,
    ):
        self._db = db
        self._drone = drone
        self._drone_id = drone_id
        self._enabled = enabled
        self._sample_interval_s = sample_interval_s
        self._flush_interval_s = flush_interval_s
        self._seeds_per_drop = seeds_per_drop

        self._tracker = FlightSessionTracker(
            drone_id,
            idle_timeout_s=session_idle_timeout_s,
            min_duration_s=session_min_duration_s,
        )
        self._queue: queue.Queue[tuple[str, str, dict[str, Any]]] = queue.Queue(
            maxsize=_MAX_QUEUE_ITEMS
        )
        self._seen_messages: deque[tuple[str, str]] = deque(maxlen=200)
        self._seen_set: set[tuple[str, str]] = set()
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._threads: list[threading.Thread] = []
        self._log_handler: _SystemLogHandler | None = None

        self._written_total = 0
        self._dropped_total = 0
        self._last_error: str | None = None

    @property
    def enabled(self) -> bool:
        return self._enabled

    @property
    def active_session_id(self) -> str | None:
        return self._tracker.active_session_id

    def start(self) -> None:
        if not self._enabled:
            return
        if self._threads:
            return
        self._stop.clear()
        self._db.connect()

        self._threads = [
            threading.Thread(target=self._writer_loop, name="mongo-writer", daemon=True),
        ]
        if self._drone is not None and self._sample_interval_s > 0:
            self._threads.append(
                threading.Thread(target=self._sample_loop, name="mongo-sampler", daemon=True)
            )
        for thread in self._threads:
            thread.start()

        handler = _SystemLogHandler(self)
        logging.getLogger(ROOT_LOGGER_NAME).addHandler(handler)
        self._log_handler = handler

    def stop(self) -> None:
        if not self._enabled:
            return
        if self._log_handler is not None:
            logging.getLogger(ROOT_LOGGER_NAME).removeHandler(self._log_handler)
            self._log_handler = None

        self._stop.set()
        for thread in self._threads:
            thread.join(2.0)
        self._threads = []

        final_session = self._tracker.finalize_active()
        if final_session is not None:
            self._enqueue(COL_FLIGHT_SESSIONS, "upsert_session", final_session)
        self.flush_once()
        self._db.close()

    # ---------- Produser Event (Selalu Non-Blocking) ----------
    def _enqueue(self, collection: str, op: str, payload: dict[str, Any]) -> None:
        if not self._enabled:
            return
        try:
            self._queue.put_nowait((collection, op, payload))
        except queue.Full:
            with self._lock:
                self._dropped_total += 1

    def ingest_status_once(self, status: DroneStatus) -> None:
        """Ambil satu snapshot status, update sesi terbang, telemetry, & STATUSTEXT."""
        if not self._enabled:
            return
        action, session_doc = self._tracker.ingest(status)
        if action in ("upsert", "complete") and session_doc is not None:
            self._enqueue(COL_FLIGHT_SESSIONS, "upsert_session", session_doc)

        if status.connected:
            self._enqueue(
                COL_TELEMETRY,
                "insert",
                build_telemetry_doc(status, self._drone_id, self._tracker.active_session_id),
            )

        for msg in status.messages:
            key = (msg.time.isoformat(), msg.text)
            if key in self._seen_set:
                continue
            if len(self._seen_messages) == self._seen_messages.maxlen:
                evicted = self._seen_messages.popleft()
                self._seen_set.discard(evicted)
            self._seen_messages.append(key)
            self._seen_set.add(key)

            lower = msg.text.lower()
            self._enqueue(
                COL_MAVLINK_EVENTS,
                "insert",
                {
                    "drone_id": self._drone_id,
                    "flight_session_id": self._tracker.active_session_id,
                    "ts": msg.time,
                    "severity": msg.severity,
                    "severity_label": _SEVERITY_LABELS.get(msg.severity, "UNKNOWN"),
                    "text": msg.text,
                    "component": msg.component,
                    "is_failsafe": any(term in lower for term in _FAILSAFE_TERMS),
                },
            )

    def on_drop(self, record: DropRecord) -> None:
        """Listener untuk `DropService.add_listener`."""
        if not self._enabled:
            return
        alt: float | None = None
        ack_result: str | None = None
        if self._drone is not None:
            snap = self._drone.get_status()
            alt = snap.alt
            if snap.servo.last_drop is not None:
                ack_result = snap.servo.last_drop.ack_result

        session_doc = self._tracker.record_drop(self._seeds_per_drop)
        if session_doc is not None:
            self._enqueue(COL_FLIGHT_SESSIONS, "upsert_session", session_doc)

        self._enqueue(
            COL_DROP_LOGS,
            "insert",
            build_drop_doc(
                record,
                self._drone_id,
                self._tracker.active_session_id,
                alt=alt,
                seeds_consumed=self._seeds_per_drop,
                source="service",
                ack_result=ack_result,
            ),
        )

    def record_command(
        self,
        *,
        channel: str,
        cmd: str,
        payload: dict[str, Any] | None = None,
        ok: bool,
        request_id: str | int | None = None,
        error_code: str | None = None,
        error_detail: str | None = None,
        duration_ms: float | None = None,
    ) -> None:
        self._enqueue(
            COL_COMMAND_LOGS,
            "insert",
            {
                "drone_id": self._drone_id,
                "flight_session_id": self._tracker.active_session_id,
                "ts": datetime.now(timezone.utc),
                "channel": channel,
                "cmd": cmd,
                "request_id": None if request_id is None else str(request_id),
                "payload": payload or {},
                "ok": ok,
                "error_code": error_code,
                "error_detail": error_detail,
                "duration_ms": duration_ms,
            },
        )

    def record_battery_seed_event(
        self,
        *,
        event_type: str,
        channel: str,
        details: dict[str, Any],
    ) -> None:
        self._enqueue(
            COL_BATTERY_SEED,
            "insert",
            {
                "drone_id": self._drone_id,
                "ts": datetime.now(timezone.utc),
                "event_type": event_type,
                "channel": channel,
                "details": details,
            },
        )

    def record_system_log(self, *, level: str, logger_name: str, message: str) -> None:
        self._enqueue(
            COL_SYSTEM_LOGS,
            "insert",
            {
                "drone_id": self._drone_id,
                "ts": datetime.now(timezone.utc),
                "level": level,
                "logger_name": logger_name,
                "message": message,
            },
        )

    # ---------- Worker Loops ----------
    def _sample_loop(self) -> None:
        while not self._stop.wait(self._sample_interval_s):
            if self._drone is None:
                continue
            try:
                self.ingest_status_once(self._drone.get_status())
            except Exception:
                log.exception("Gagal mengambil snapshot telemetri")

    def _writer_loop(self) -> None:
        while not self._stop.wait(self._flush_interval_s):
            self.flush_once()

    def flush_once(self) -> int:
        """Kirim seluruh batch yang mengantre di queue ke MongoDB."""
        if not self._enabled:
            return 0

        items: list[tuple[str, str, dict[str, Any]]] = []
        while len(items) < _BATCH_LIMIT:
            try:
                items.append(self._queue.get_nowait())
            except queue.Empty:
                break
        if not items:
            return 0

        if not self._db.connect():
            self._last_error = self._db.last_error
            with self._lock:
                self._dropped_total += len(items)
            return 0

        inserts: dict[str, list[dict[str, Any]]] = defaultdict(list)
        session_upserts: dict[str, dict[str, Any]] = {}
        for col, op, doc in items:
            if op == "upsert_session":
                session_upserts[doc["id"]] = doc
            else:
                inserts[col].append(doc)

        written = 0
        try:
            for col_name, docs in inserts.items():
                col = self._db.collection(col_name)
                if col is not None and docs:
                    col.insert_many(docs, ordered=False)
                    written += len(docs)

            if session_upserts:
                col = self._db.collection(COL_FLIGHT_SESSIONS)
                if col is not None:
                    ops = [
                        UpdateOne({"id": sid}, {"$set": sdoc}, upsert=True)
                        for sid, sdoc in session_upserts.items()
                    ]
                    col.bulk_write(ops, ordered=False)
                    written += len(ops)

            with self._lock:
                self._written_total += written
            self._last_error = None
        except Exception as exc:
            self._last_error = str(exc)
            with self._lock:
                self._dropped_total += len(items) - written
            log.warning("Batch write MongoDB gagal: %s", exc)
        return written

    def stats(self) -> dict[str, Any]:
        with self._lock:
            return {
                "enabled": self._enabled,
                "connected": self._db.ping() if self._enabled else False,
                "db_name": self._db.db_name,
                "queue_size": self._queue.qsize(),
                "written_total": self._written_total,
                "dropped_total": self._dropped_total,
                "active_session_id": self._tracker.active_session_id,
                "last_error": self._last_error or self._db.last_error,
            }
