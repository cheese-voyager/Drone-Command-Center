"""Endpoint HTTP untuk membaca dan mengirim event penerbangan ber-GPS (`events.json` + MongoDB)."""
from fastapi import APIRouter, Query, status

from app.api.deps import EventDep
from app.schemas.event import (
    FlightEvent,
    FlightEventBatchRequest,
    FlightEventCreateRequest,
)

router = APIRouter(tags=["Flight Events"])


@router.get("/events", response_model=list[FlightEvent])
def list_events(
    events: EventDep,
    type: str | None = None,
    session_id: str | None = None,
    limit: int = Query(200, ge=1, le=1000),
):
    """Ambil riwayat event penerbangan lokal (`events.json`), termasuk koordinat GPS."""
    return events.list(event_type=type, session_id=session_id, limit=limit)


@router.post("/events", response_model=FlightEvent, status_code=status.HTTP_201_CREATED)
@router.post("/api/events", response_model=FlightEvent, include_in_schema=False)
def create_event(payload: FlightEventCreateRequest, events: EventDep):
    """Kirim satu event penerbangan (dengan atau tanpa GPS; bila kosong ambil dari DroneService)."""
    return events.ingest_external(payload)


@router.post("/events/batch", response_model=list[FlightEvent], status_code=status.HTTP_201_CREATED)
def create_events_batch(payload: FlightEventBatchRequest, events: EventDep):
    """Kirim kumpulan event penerbangan sekaligus."""
    return [events.ingest_external(item) for item in payload.events]
