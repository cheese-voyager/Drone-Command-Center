"""Ingestion endpoint for normalized Pixhawk telemetry from the IoT logger."""
from datetime import datetime, timezone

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
    summaries: dict[str, dict] = {}
    persist = mongo.connected
    telemetry_docs: list[dict] = []
    event_docs: list[dict] = []
    now_utc = datetime.now(timezone.utc) if persist else None
    now_iso = now_utc.isoformat() if now_utc else ""
    now_unix = now_utc.timestamp() if now_utc else 0.0

    for sample in samples:
        normalized, derived, summary, events, elapsed_s = processor.process(sample)
        drone.ingest_telemetry(sample, normalized, derived, elapsed_s)

        if persist:
            ts = sample.timestamp or now_iso
            doc = {
                "session_id": sample.session_id,
                "source": sample.source,
                "timestamp": ts,
                "timestamp_unix": now_unix,
                "data": normalized,
                "derived": derived.model_dump(),
            }
            if elapsed_s is not None:
                doc["elapsed_s"] = elapsed_s
            telemetry_docs.append(doc)
            for event_type, event_payload in events:
                event_docs.append(
                    {
                        "session_id": sample.session_id,
                        "event_type": event_type,
                        "timestamp": ts,
                        "timestamp_unix": now_unix,
                        **event_payload,
                    }
                )

        latest_derived = derived
        latest_session_id = sample.session_id
        summaries[sample.session_id] = summary

    if persist:
        mongo.record_telemetry_batch(telemetry_docs)
        mongo.record_events_batch(event_docs)
        for sid, summary in summaries.items():
            mongo.upsert_session(sid, summary)

    assert latest_derived is not None
    return TelemetryIngestResponse(
        session_id=latest_session_id,
        accepted=len(samples),
        latest_derived=latest_derived,
    )
