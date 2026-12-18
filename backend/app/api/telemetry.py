"""Ingestion endpoint for normalized Pixhawk telemetry from the IoT logger."""
from fastapi import APIRouter

from app.api.deps import DroneDep, MongoDep, TelemetryDep
from app.schemas.telemetry import (
    PixhawkTelemetrySample,
    TelemetryBatchRequest,
    TelemetryIngestResponse,
)

router = APIRouter(prefix="/api", tags=["Telemetry"])


@router.post("/telemetry", response_model=TelemetryIngestResponse)
def ingest_telemetry(
    payload: PixhawkTelemetrySample | TelemetryBatchRequest,
    drone: DroneDep,
    processor: TelemetryDep,
    mongo: MongoDep,
):
    """Receive single or batch normalized Pixhawk telemetry samples, compute derived
    metrics, update live DroneService state, and persist to MongoDB when enabled."""
    samples = payload.samples if isinstance(payload, TelemetryBatchRequest) else [payload]

    latest_derived = None
    latest_session_id = samples[-1].session_id
    latest_summary: dict | None = None

    for sample in samples:
        normalized, derived, summary, events = processor.process(sample)
        drone.ingest_telemetry(sample, normalized, derived)

        mongo.record_telemetry(
            sample.session_id,
            sample.source,
            normalized,
            timestamp=sample.timestamp,
            elapsed_s=sample.elapsed_s,
            derived=derived.model_dump(),
        )
        for event_type, event_payload in events:
            mongo.record_event(
                sample.session_id,
                event_type,
                event_payload,
                timestamp=sample.timestamp,
            )

        latest_derived = derived
        latest_session_id = sample.session_id
        latest_summary = summary

    if latest_summary is not None:
        mongo.upsert_session(latest_session_id, latest_summary)

    assert latest_derived is not None
    return TelemetryIngestResponse(
        session_id=latest_session_id,
        accepted=len(samples),
        latest_derived=latest_derived,
    )
