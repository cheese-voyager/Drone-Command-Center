"""Endpoint HTTP untuk memeriksa status MongoDB dan membaca riwayat/log."""
from datetime import datetime

from fastapi import APIRouter, Query

from app.api.deps import LogRepoDep, LogsDep
from app.schemas.logs import (
    BatterySeedEventRecord,
    CommandLogRecord,
    DropLogRecord,
    FlightSessionRecord,
    MavlinkEventLogRecord,
    MongoHealthResponse,
    SystemLogRecord,
    TelemetryLogRecord,
)

router = APIRouter(tags=["Database & Logs"])


@router.get("/db/health", response_model=MongoHealthResponse)
def db_health(logs: LogsDep, repo: LogRepoDep):
    """Status koneksi MongoDB, jumlah antrean log, dan ringkasan isi collection."""
    info = logs.stats()
    info["collections"] = repo.collection_counts() if info["connected"] else {}
    return info


@router.post("/db/flush")
def db_flush(logs: LogsDep):
    """Kirim paksa batch log yang masih mengantre di memori ke MongoDB."""
    return {"flushed": logs.flush_once()}


@router.get("/flights", response_model=list[FlightSessionRecord])
def list_flights(
    repo: LogRepoDep,
    drone_id: str | None = None,
    status: str | None = None,
    limit: int = Query(50, ge=1, le=1000),
):
    return repo.list_flights(drone_id=drone_id, status=status, limit=limit)


@router.get("/flights/{session_id}", response_model=FlightSessionRecord)
def get_flight(session_id: str, repo: LogRepoDep):
    return repo.get_flight(session_id)


@router.get("/logs/telemetry", response_model=list[TelemetryLogRecord])
def list_telemetry(
    repo: LogRepoDep,
    session_id: str | None = None,
    drone_id: str | None = None,
    start: datetime | None = None,
    end: datetime | None = None,
    limit: int = Query(500, ge=1, le=1000),
):
    return repo.list_telemetry(
        session_id=session_id, drone_id=drone_id, start=start, end=end, limit=limit
    )


@router.get("/logs/drops", response_model=list[DropLogRecord])
def list_drop_logs(
    repo: LogRepoDep,
    drone_id: str | None = None,
    session_id: str | None = None,
    limit: int = Query(200, ge=1, le=1000),
):
    return repo.list_drops(drone_id=drone_id, session_id=session_id, limit=limit)


@router.get("/logs/commands", response_model=list[CommandLogRecord])
def list_command_logs(
    repo: LogRepoDep,
    drone_id: str | None = None,
    cmd: str | None = None,
    ok: bool | None = None,
    limit: int = Query(100, ge=1, le=1000),
):
    return repo.list_commands(drone_id=drone_id, cmd=cmd, ok=ok, limit=limit)


@router.get("/logs/events", response_model=list[MavlinkEventLogRecord])
def list_event_logs(
    repo: LogRepoDep,
    drone_id: str | None = None,
    session_id: str | None = None,
    event_type: str | None = None,
    is_failsafe: bool | None = None,
    max_severity: int | None = Query(None, ge=0, le=7),
    limit: int = Query(100, ge=1, le=1000),
):
    return repo.list_events(
        drone_id=drone_id,
        session_id=session_id,
        event_type=event_type,
        is_failsafe=is_failsafe,
        max_severity=max_severity,
        limit=limit,
    )


@router.get("/logs/battery-seed", response_model=list[BatterySeedEventRecord])
def list_battery_seed_logs(
    repo: LogRepoDep,
    drone_id: str | None = None,
    session_id: str | None = None,
    event_type: str | None = None,
    limit: int = Query(100, ge=1, le=1000),
):
    return repo.list_battery_seed_events(
        drone_id=drone_id,
        session_id=session_id,
        event_type=event_type,
        limit=limit,
    )


@router.get("/logs/system", response_model=list[SystemLogRecord])
def list_system_logs(
    repo: LogRepoDep,
    level: str | None = None,
    limit: int = Query(100, ge=1, le=1000),
):
    return repo.list_system_logs(level=level, limit=limit)
