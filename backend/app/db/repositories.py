"""Query pembacaan riwayat dan log dari MongoDB untuk endpoint REST."""
from __future__ import annotations

from datetime import datetime
from typing import Any

from pymongo import ASCENDING, DESCENDING

from app.core.exceptions import AppError
from app.db.client import (
    ALL_COLLECTIONS,
    COL_BATTERY_SEED,
    COL_COMMAND_LOGS,
    COL_DROP_LOGS,
    COL_FLIGHT_SESSIONS,
    COL_MAVLINK_EVENTS,
    COL_SYSTEM_LOGS,
    COL_TELEMETRY,
    MongoDatabase,
)

MAX_QUERY_LIMIT = 1000


class DbUnavailableError(AppError):
    status_code = 503
    code = "db_unavailable"
    default_message = "MongoDB tidak aktif atau tidak terhubung"


class FlightNotFoundError(AppError):
    status_code = 404
    code = "flight_not_found"
    default_message = "Sesi penerbangan tidak ditemukan"


def _normalize(doc: dict[str, Any]) -> dict[str, Any]:
    out = dict(doc)
    if "_id" in out:
        out["_id"] = str(out["_id"])
    return out


def _clamp_limit(limit: int) -> int:
    return max(1, min(limit, MAX_QUERY_LIMIT))


class LogRepository:
    """Layer baca untuk query ke seluruh collection log MongoDB."""

    def __init__(self, db: MongoDatabase, *, enabled: bool = False):
        self._db = db
        self._enabled = enabled

    def _col(self, name: str) -> Any:
        if not self._enabled:
            raise DbUnavailableError("MongoDB dinonaktifkan (MONGO_ENABLED=false)")
        col = self._db.collection(name)
        if col is None:
            raise DbUnavailableError(self._db.last_error or "Gagal terhubung ke MongoDB")
        return col

    def list_flights(
        self,
        *,
        drone_id: str | None = None,
        status: str | None = None,
        limit: int = 50,
    ) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if drone_id:
            query["drone_id"] = drone_id
        if status:
            query["status"] = status
        cursor = (
            self._col(COL_FLIGHT_SESSIONS)
            .find(query)
            .sort("start", DESCENDING)
            .limit(_clamp_limit(limit))
        )
        return [_normalize(doc) for doc in cursor]

    def get_flight(self, session_id: str) -> dict[str, Any]:
        doc = self._col(COL_FLIGHT_SESSIONS).find_one({"id": session_id})
        if doc is None:
            raise FlightNotFoundError(f"Sesi penerbangan '{session_id}' tidak ditemukan")
        return _normalize(doc)

    def list_telemetry(
        self,
        *,
        session_id: str | None = None,
        drone_id: str | None = None,
        start: datetime | None = None,
        end: datetime | None = None,
        limit: int = 500,
    ) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if session_id:
            query["meta.session_id"] = session_id
        if drone_id:
            query["meta.drone_id"] = drone_id
        if start or end:
            ts_filter: dict[str, Any] = {}
            if start:
                ts_filter["$gte"] = start
            if end:
                ts_filter["$lte"] = end
            query["ts"] = ts_filter

        cursor = (
            self._col(COL_TELEMETRY)
            .find(query)
            .sort("ts", ASCENDING)
            .limit(_clamp_limit(limit))
        )
        return [_normalize(doc) for doc in cursor]

    def list_drops(
        self,
        *,
        drone_id: str | None = None,
        session_id: str | None = None,
        limit: int = 200,
    ) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if drone_id:
            query["drone_id"] = drone_id
        if session_id:
            query["flight_session_id"] = session_id
        cursor = (
            self._col(COL_DROP_LOGS)
            .find(query)
            .sort("ts", DESCENDING)
            .limit(_clamp_limit(limit))
        )
        return [_normalize(doc) for doc in cursor]

    def list_commands(
        self,
        *,
        drone_id: str | None = None,
        cmd: str | None = None,
        ok: bool | None = None,
        limit: int = 100,
    ) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if drone_id:
            query["drone_id"] = drone_id
        if cmd:
            query["cmd"] = cmd
        if ok is not None:
            query["ok"] = ok
        cursor = (
            self._col(COL_COMMAND_LOGS)
            .find(query)
            .sort("ts", DESCENDING)
            .limit(_clamp_limit(limit))
        )
        return [_normalize(doc) for doc in cursor]

    def list_events(
        self,
        *,
        drone_id: str | None = None,
        session_id: str | None = None,
        event_type: str | None = None,
        is_failsafe: bool | None = None,
        max_severity: int | None = None,
        limit: int = 100,
    ) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if drone_id:
            query["drone_id"] = drone_id
        if session_id:
            query["flight_session_id"] = session_id
        if event_type:
            query["event_type"] = event_type
        if is_failsafe is not None:
            query["is_failsafe"] = is_failsafe
        if max_severity is not None:
            query["severity"] = {"$lte": max_severity}
        cursor = (
            self._col(COL_MAVLINK_EVENTS)
            .find(query)
            .sort("ts", DESCENDING)
            .limit(_clamp_limit(limit))
        )
        return [_normalize(doc) for doc in cursor]

    def list_battery_seed_events(
        self,
        *,
        drone_id: str | None = None,
        session_id: str | None = None,
        event_type: str | None = None,
        limit: int = 100,
    ) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if drone_id:
            query["drone_id"] = drone_id
        if session_id:
            query["flight_session_id"] = session_id
        if event_type:
            query["event_type"] = event_type
        cursor = (
            self._col(COL_BATTERY_SEED)
            .find(query)
            .sort("ts", DESCENDING)
            .limit(_clamp_limit(limit))
        )
        return [_normalize(doc) for doc in cursor]

    def list_system_logs(
        self,
        *,
        level: str | None = None,
        limit: int = 100,
    ) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if level:
            query["level"] = level.upper()
        cursor = (
            self._col(COL_SYSTEM_LOGS)
            .find(query)
            .sort("ts", DESCENDING)
            .limit(_clamp_limit(limit))
        )
        return [_normalize(doc) for doc in cursor]

    def collection_counts(self) -> dict[str, int]:
        if not self._enabled or not self._db.connect():
            return {}
        counts: dict[str, int] = {}
        for name in ALL_COLLECTIONS:
            col = self._db.collection(name)
            if col is not None:
                try:
                    counts[name] = col.count_documents({})
                except Exception:
                    counts[name] = 0
        return counts
