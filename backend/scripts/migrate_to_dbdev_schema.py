"""Idempotent migration from legacy `process` collections (`telemetry_samples`, `flight_events`,
old `flight_sessions`) into the unified `DBdev` MongoDB collections (`telemetry_logs`,
`mavlink_event_logs`, `battery_seed_events`, `flight_sessions`).

Usage (from `backend/`):
    .venv/Scripts/python scripts/migrate_to_dbdev_schema.py
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

from pymongo import ASCENDING

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.api.telemetry import build_ingested_session_doc  # noqa: E402
from app.core.config import Settings, get_settings  # noqa: E402
from app.db import (  # noqa: E402
    COL_BATTERY_SEED,
    COL_FLIGHT_SESSIONS,
    COL_MAVLINK_EVENTS,
    COL_TELEMETRY,
    LogService,
    MongoDatabase,
    build_ingested_telemetry_doc,
    parse_utc_timestamp,
)
from app.schemas.drop import is_valid_geo  # noqa: E402
from app.schemas.telemetry import PixhawkTelemetrySample  # noqa: E402
from app.services.event_service import EventHistory, EventService  # noqa: E402
from app.services.telemetry_processor import TelemetryProcessor  # noqa: E402

LEGACY_TELEMETRY_COL = "telemetry_samples"
LEGACY_EVENTS_COL = "flight_events"


def migrate_database(
    raw_db: Any,
    settings: Settings,
    *,
    drone_id: str | None = None,
    drop_legacy: bool = False,
) -> dict[str, int]:
    """Migrate legacy documents inside `raw_db` (real pymongo Database or FakeDatabase)."""
    resolved_drone_id = drone_id or settings.mqtt_device_id

    # 1. Upgrade any pre-existing flight_sessions docs missing `id` and drop legacy `session_id_1`
    sessions_col = raw_db[COL_FLIGHT_SESSIONS]
    if hasattr(sessions_col, "index_information"):
        idx_info = sessions_col.index_information()
        if "session_id_1" in idx_info:
            sessions_col.drop_index("session_id_1")

    legacy_sessions = list(sessions_col.find({}))
    for sdoc in legacy_sessions:
        if "id" not in sdoc and "session_id" in sdoc:
            sid = sdoc["session_id"]
            start_dt = parse_utc_timestamp(sdoc.get("start_time") or sdoc.get("created_at"))
            end_dt = parse_utc_timestamp(sdoc.get("end_time") or sdoc.get("updated_at"))
            dist_m = float(sdoc.get("distance_traveled_m") or 0.0)
            upgraded = {
                "id": sid,
                "drone_id": resolved_drone_id,
                "start": start_dt,
                "end": end_dt,
                "duration_s": float(sdoc.get("duration_s") or 0.0),
                "distance_km": round(dist_m / 1000.0, 5),
                "distance_traveled_m": dist_m,
                "max_alt_m": sdoc.get("max_alt_m"),
                "max_speed_mps": sdoc.get("peak_speed_ms"),
                "avg_speed_mps": sdoc.get("average_speed_ms"),
                "lowest_moving_speed_ms": sdoc.get("lowest_moving_speed_ms"),
                "seeds_start": None,
                "seeds_end": None,
                "seeds_used": None,
                "drop_count": int(sdoc.get("drop_count") or 0),
                "battery_start_percent": sdoc.get("latest_battery_percentage"),
                "battery_end_percent": sdoc.get("latest_battery_percentage"),
                "mode_summary": list(sdoc.get("flight_modes") or []),
                "sample_count": int(sdoc.get("sample_count") or 0),
                "armed_sample_count": int(sdoc.get("armed_sample_count") or 0),
                "home_latitude": sdoc.get("home_latitude"),
                "home_longitude": sdoc.get("home_longitude"),
                "status": "completed",
            }
            if hasattr(sessions_col, "replace_one"):
                sessions_col.replace_one({"_id": sdoc["_id"]}, upgraded)

    # 2. Ensure Time Series collection & all DBdev indexes exist
    mongo_db = MongoDatabase(
        None,
        settings.mongo_db_name,
        telemetry_ttl_s=settings.mongo_telemetry_ttl_days * 86400,
        system_log_ttl_s=settings.mongo_system_log_ttl_days * 86400,
        database=raw_db,
    )
    mongo_db.connect()

    existing_cols = set(raw_db.list_collection_names())
    if LEGACY_TELEMETRY_COL not in existing_cols:
        return {"sessions": 0, "telemetry": 0, "mavlink_events": 0, "battery_events": 0}

    legacy_tel_col = raw_db[LEGACY_TELEMETRY_COL]
    cursor = legacy_tel_col.find({}).sort("timestamp", ASCENDING)
    by_session: dict[str, list[dict[str, Any]]] = {}
    for raw_doc in cursor:
        sid = raw_doc.get("session_id")
        if sid:
            by_session.setdefault(str(sid), []).append(raw_doc)

    logs = LogService(
        mongo_db,
        drone_id=resolved_drone_id,
        enabled=True,
        sample_interval_s=0.0,
        flush_interval_s=60.0,
    )
    event_history = EventHistory(settings.events_path)
    events_svc = EventService(
        event_history,
        None,
        logs,
        drone_id=resolved_drone_id,
        low_battery_warning_pct=settings.low_battery_warning_percent,
        low_battery_critical_pct=settings.low_battery_critical_percent,
    )
    processor = TelemetryProcessor(settings)

    migrated_sessions = 0
    migrated_telemetry = 0
    before_mav_events = raw_db[COL_MAVLINK_EVENTS].count_documents({})
    before_batt_events = raw_db[COL_BATTERY_SEED].count_documents({})

    for sid, raw_samples in by_session.items():
        # Idempotency check: skip session if already migrated into telemetry_logs
        if raw_db[COL_TELEMETRY].count_documents({"meta.session_id": sid}) > 0:
            continue

        telemetry_docs: list[dict[str, Any]] = []
        latest_summary: dict[str, Any] | None = None

        for raw_doc in raw_samples:
            data_dict = dict(raw_doc.get("data") or {})
            sample = PixhawkTelemetrySample(
                session_id=sid,
                source=str(raw_doc.get("source") or "pixhawk_logger"),
                timestamp=raw_doc.get("timestamp"),
                elapsed_s=raw_doc.get("elapsed_s"),
                **{
                    k: v
                    for k, v in data_dict.items()
                    if k in PixhawkTelemetrySample.model_fields
                },
            )
            normalized, derived, summary, raw_events, elapsed = processor.process(sample)
            latest_summary = summary
            ts = parse_utc_timestamp(sample.timestamp)

            detected = events_svc.observe_telemetry_sample(sample, normalized, ts=ts)
            detected_types = {ev.type for ev in detected}

            telemetry_docs.append(
                build_ingested_telemetry_doc(
                    sample, normalized, derived, elapsed, resolved_drone_id
                )
            )

            fix_raw = normalized.get("gps_fix_type")
            has_fix = is_valid_geo(
                normalized.get("latitude"), normalized.get("longitude")
            ) and (fix_raw is None or int(fix_raw) >= 2)
            lat = normalized.get("latitude") if has_fix else None
            lon = normalized.get("longitude") if has_fix else None
            alt = normalized.get("altitude_relative_m")

            for ev_type, ev_payload in raw_events:
                if ev_type in ("statustext", "fence_breach") and "failsafe" in detected_types:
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
                    session_id=sid,
                    is_failsafe=False,
                    lat=lat,
                    lon=lon,
                    alt=alt,
                    gps_fix=has_fix,
                    data=ev_payload,
                )

        if telemetry_docs:
            logs.record_telemetry_batch(telemetry_docs)
            migrated_telemetry += len(telemetry_docs)
        if latest_summary is not None:
            logs.upsert_flight_session(
                build_ingested_session_doc(sid, latest_summary, resolved_drone_id)
            )
            migrated_sessions += 1
        logs.flush_once()

    if drop_legacy:
        for col_name in (LEGACY_TELEMETRY_COL, LEGACY_EVENTS_COL):
            if col_name in existing_cols and hasattr(raw_db, "drop_collection"):
                raw_db.drop_collection(col_name)

    after_mav_events = raw_db[COL_MAVLINK_EVENTS].count_documents({})
    after_batt_events = raw_db[COL_BATTERY_SEED].count_documents({})
    return {
        "sessions": migrated_sessions,
        "telemetry": migrated_telemetry,
        "mavlink_events": after_mav_events - before_mav_events,
        "battery_events": after_batt_events - before_batt_events,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Migrate legacy MongoDB data to DBdev schema")
    ap.add_argument("--drop-legacy", action="store_true", help="Drop old collections after migrate")
    args = ap.parse_args()

    from pymongo import MongoClient

    settings = get_settings()
    if not settings.mongo_uri:
        print("ERROR: MONGO_URI is not configured in backend/.env", file=sys.stderr)
        return 1

    client = MongoClient(
        settings.mongo_uri.get_secret_value(),
        serverSelectionTimeoutMS=5000,
    )
    raw_db = client[settings.mongo_db_name]
    stats = migrate_database(raw_db, settings, drop_legacy=args.drop_legacy)
    print(f"Migration complete on '{settings.mongo_db_name}': {stats}")
    client.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
