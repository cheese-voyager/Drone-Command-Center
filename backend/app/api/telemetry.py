"""Ingestion endpoint for normalized Pixhawk telemetry from the IoT logger."""
from typing import Any

from fastapi import APIRouter

from app.api.deps import DroneDep, EventDep, LogsDep, TelemetryDep
from app.db.log_service import build_ingested_telemetry_doc, parse_utc_timestamp
from app.schemas.drop import is_valid_geo
from app.schemas.telemetry import (
    PixhawkTelemetrySample,
    TelemetryBatchRequest,
    TelemetryIngestResponse,
)

router = APIRouter(prefix="/api", tags=["Telemetry"])


def build_ingested_session_doc(
    session_id: str, summary: dict[str, Any], drone_id: str
) -> dict[str, Any]:
    """Petakan ringkasan `TelemetryProcessor` ke schema `flight_sessions` (`DBdev` + `process`)."""
    start_dt = parse_utc_timestamp(summary.get("start_time"))
    end_dt = (
        parse_utc_timestamp(summary.get("end_time"))
        if summary.get("end_time")
        else start_dt
    )
    duration_s = summary.get("duration_s")
    if duration_s is None:
        duration_s = round(max(0.0, (end_dt - start_dt).total_seconds()), 2)
    dist_m = float(summary.get("distance_traveled_m") or 0.0)

    return {
        "id": session_id,
        "drone_id": drone_id,
        "start": start_dt,
        "end": end_dt,
        "duration_s": float(duration_s),
        "distance_km": round(dist_m / 1000.0, 5),
        "distance_traveled_m": dist_m,
        "max_alt_m": summary.get("max_alt_m"),
        "max_speed_mps": summary.get("peak_speed_ms"),
        "avg_speed_mps": summary.get("average_speed_ms"),
        "lowest_moving_speed_ms": summary.get("lowest_moving_speed_ms"),
        "seeds_start": None,
        "seeds_end": None,
        "seeds_used": None,
        "drop_count": 0,
        "battery_start_percent": summary.get("battery_start_percentage"),
        "battery_end_percent": summary.get("latest_battery_percentage"),
        "latest_battery_voltage_v": summary.get("latest_battery_voltage_v"),
        "latest_radio_rssi_dbm": summary.get("latest_radio_rssi_dbm"),
        "mode_summary": list(summary.get("flight_modes") or []),
        "sample_count": int(summary.get("sample_count") or 0),
        "armed_sample_count": int(summary.get("armed_sample_count") or 0),
        "home_latitude": summary.get("home_latitude"),
        "home_longitude": summary.get("home_longitude"),
        "status": "completed",
    }


@router.post("/telemetry", response_model=TelemetryIngestResponse)
def ingest_telemetry(
    payload: PixhawkTelemetrySample | TelemetryBatchRequest,
    telemetry: TelemetryDep,
    drone: DroneDep,
    logs: LogsDep,
    events_svc: EventDep,
) -> TelemetryIngestResponse:
    """Accept a single normalized Pixhawk sample or a batch, compute derived
    metrics, update live DroneService state, detect GPS flight events, and persist to MongoDB."""
    samples = (
        payload.samples if isinstance(payload, TelemetryBatchRequest) else [payload]
    )

    persist = logs.enabled
    telemetry_docs: list[dict[str, Any]] = []
    session_summaries: dict[str, dict[str, Any]] = {}

    latest_derived = None
    last_session_id = samples[-1].session_id

    for sample in samples:
        normalized, derived, summary, raw_events, elapsed = telemetry.process(sample)
        latest_derived = derived
        ts = parse_utc_timestamp(sample.timestamp)
        drone.ingest_telemetry(sample, normalized, derived, elapsed)

        detected = events_svc.observe_telemetry_sample(sample, normalized, ts=ts)
        detected_types = {ev.type for ev in detected}

        if persist:
            telemetry_docs.append(
                build_ingested_telemetry_doc(
                    sample, normalized, derived, elapsed, logs.drone_id
                )
            )
            session_summaries[sample.session_id] = build_ingested_session_doc(
                sample.session_id, summary, logs.drone_id
            )

            fix_raw = normalized.get("gps_fix_type")
            has_fix = is_valid_geo(
                normalized.get("latitude"), normalized.get("longitude")
            ) and (fix_raw is None or int(fix_raw) >= 2)
            lat = normalized.get("latitude") if has_fix else None
            lon = normalized.get("longitude") if has_fix else None
            alt = normalized.get("altitude_relative_m")

            for ev_type, ev_payload in raw_events:
                if ev_type == "statustext" and "failsafe" in detected_types:
                    continue
                if ev_type == "fence_breach" and "failsafe" in detected_types:
                    continue
                text = (
                    str(ev_payload.get("text"))
                    if ev_type == "statustext"
                    else f"{ev_type}: {ev_payload}"
                )
                logs.record_mavlink_event(
                    event_type=ev_type,
                    text=text,
                    severity=6,
                    ts=ts,
                    session_id=sample.session_id,
                    is_failsafe=False,
                    lat=lat,
                    lon=lon,
                    alt=alt,
                    gps_fix=has_fix,
                    data=ev_payload,
                )

    if persist:
        logs.record_telemetry_batch(telemetry_docs)
        for sdoc in session_summaries.values():
            logs.upsert_flight_session(sdoc)
        logs.flush_once()

    assert latest_derived is not None
    return TelemetryIngestResponse(
        session_id=last_session_id,
        accepted=len(samples),
        latest_derived=latest_derived,
    )
