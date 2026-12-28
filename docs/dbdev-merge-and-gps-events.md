# DBdev Database Layer Merge & GPS Flight Events

**Date:** 2026-12-28  
**Branch:** `process`  
**Scope:** Backend MongoDB persistence layer (`DBdev` port), additive `DroneStatus` expansion, GPS drop/flight event tracking with offline JSON backups, logger ingestion mapping, and live data migration.  
**Out of scope:** `DBdev` web/mobile frontends and unrelated branch files.

---

## Summary of Changes

### 1. Ported `DBdev` 7-Collection MongoDB Layer (`backend/app/db/`)
Replaced the single-class `services/mongo_store.py` (3 collections) with `DBdev`'s non-blocking queued writer, background threads, and query repository:

| Collection | Type / Retention | Key Indexes | Purpose |
|---|---|---|---|
| `telemetry_logs` | Time Series (`ts`, `meta`), 30-day TTL | `(meta.session_id, ts)` | Flat telemetry from live MAVLink sampling and logger `POST /api/telemetry` (extra logger metrics stored in `extra`) |
| `flight_sessions` | Standard | `id` unique, `(drone_id, start desc)` | Flight session summaries using `DBdev` field names (`id`, `start`, `end`, `distance_km`, `drop_count`, `status`) |
| `drop_logs` | Standard | `(drone_id, ts desc)`, `(flight_session_id, ts)`, sparse `2dsphere` on `location` | Seed-bomb drops with GPS, altitude, `gps_fix`, `seeds_remaining`, `ack_result`, and GeoJSON `Point` |
| `mavlink_event_logs` | Standard | `(drone_id, ts desc)`, `(flight_session_id, ts)`, `(is_failsafe, ts desc)`, sparse `2dsphere` on `location` | `STATUSTEXT`, failsafes, `takeoff`, `landing`, `rtl`, `waypoint_reached`, `arm_state_changed`, `flight_mode_changed` |
| `battery_seed_events` | Standard | `(drone_id, event_type, ts desc)`, sparse `2dsphere` on `location` | Manual battery/seed/drop-config changes and automatic `low_battery_warning` (35%) / `low_battery_critical` (25%) events |
| `command_logs` | Standard | `(drone_id, ts desc)`, `(cmd, ok, ts desc)` | Audit log for REST and MQTT commands |
| `system_logs` | Standard, 14-day TTL | `ts` TTL | Backend `WARNING` / `ERROR` log capture |

### 2. Additive `DroneStatus` Expansion (Option A)
Expanded `backend/app/schemas/status.py`, `backend/app/services/mavlink_client.py`, and `backend/app/services/drone_service.py` with `DBdev`'s diagnostic and navigation sub-models (`TimeInfo`, `PowerInfo`, `GpsInfo`, `NavInfo`, `MissionInfo` including `MISSION_ITEM_REACHED`, `HealthInfo`, `LinkInfo`, `ServoInfo`, and `messages`) while keeping `telemetry` and `derived` for existing consumers.

### 3. GPS Drop Metadata, Flight Event Detectors & Offline Backups
- **Drops (`DropRecord` / `DropService`)**: records `lat`, `lon`, `alt`, `gps_fix`, `seeds_remaining`, and `session_id`. When there is no valid GPS fix (`lat`/`lon` null, `(0, 0)`, or `gps_fix_type < 2`), coordinates are stored as `null`, `gps_fix: false`, and `location` is omitted so the sparse `2dsphere` index stays valid.
- **Events (`EventService` / `EventHistory`)**: detects `drop`, `takeoff`, `landing`, `rtl`, `low_battery` (**35%** warning, **25%** critical), `failsafe`, and `waypoint_reached` from both live MAVLink streams and HTTP logger ingestion (`POST /api/telemetry`).
- **Offline backups**: `backend/data/drops.json` and `backend/data/events.json` are always written regardless of `MONGO_ENABLED`.

### 4. Logger Ingestion Mapping (`POST /api/telemetry`)
`backend/app/api/telemetry.py` now writes directly into `telemetry_logs` (flat fields + `extra`), `mavlink_event_logs`, `battery_seed_events`, and `flight_sessions` (using `DBdev`'s schema).

### 5. REST & MQTT Command Audit
- `backend/app/main.py`: HTTP middleware audits `POST /drop`, `/drop/config`, `/seed/load`, `/battery`, `/thruster/test`, and `/thruster/stop` into `command_logs` (and `battery_seed_events` on battery/seed/drop-config updates).
- `backend/app/services/mqtt_service.py`: command listeners audit MQTT commands into the same collections.

### 6. Live Database Migration
Added idempotent migration script `backend/scripts/migrate_to_dbdev_schema.py` to upgrade legacy `process` collections (`telemetry_samples`, `flight_events`, old `flight_sessions`) into the new collections.

---

## File Changes

**Added**
- `backend/app/db/__init__.py`
- `backend/app/db/client.py`
- `backend/app/db/log_service.py`
- `backend/app/db/repositories.py`
- `backend/app/db/session_tracker.py`
- `backend/app/api/logs.py`
- `backend/app/api/events.py`
- `backend/app/schemas/logs.py`
- `backend/app/schemas/event.py`
- `backend/app/services/event_service.py`
- `backend/scripts/migrate_to_dbdev_schema.py`
- `backend/tests/mocks/fake_mongo.py`
- `backend/tests/test_mongo_logs.py`
- `backend/tests/test_events_and_migration.py`

**Modified**
- `backend/.env.example`, `backend/requirements.txt` (`pymongo[srv]>=4.10`)
- `backend/app/core/config.py`, `backend/app/core/constants.py`
- `backend/app/schemas/__init__.py`, `backend/app/schemas/drop.py`, `backend/app/schemas/status.py`
- `backend/app/services/__init__.py`, `backend/app/services/drone_service.py`, `backend/app/services/drop_service.py`, `backend/app/services/mavlink_client.py`, `backend/app/services/mqtt_service.py`, `backend/app/services/telemetry_processor.py`
- `backend/app/api/deps.py`, `backend/app/api/router.py`, `backend/app/api/telemetry.py`
- `backend/app/main.py`
- `backend/tests/mocks/fake_mavlink.py`, `backend/tests/test_mqtt.py`, `backend/tests/test_status.py`, `backend/tests/test_telemetry_ingest.py`

**Deleted**
- `backend/app/services/mongo_store.py`
- `backend/tests/test_mongo_store.py`

---

## New / Updated API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/db/health` | MongoDB connection status, queue stats, and collection counts |
| `POST` | `/db/flush` | Force flush queued log batches to MongoDB |
| `GET` | `/flights` | List flight sessions (`drone_id`, `status`, `limit`) |
| `GET` | `/flights/{session_id}` | Get single flight session |
| `GET` | `/logs/telemetry` | Query `telemetry_logs` (`session_id`, `drone_id`, `start`, `end`, `limit`) |
| `GET` | `/logs/drops` | Query `drop_logs` (`drone_id`, `session_id`, `limit`) |
| `GET` | `/logs/commands` | Query `command_logs` (`drone_id`, `cmd`, `ok`, `limit`) |
| `GET` | `/logs/events` | Query `mavlink_event_logs` (`drone_id`, `session_id`, `event_type`, `is_failsafe`, `max_severity`, `limit`) |
| `GET` | `/logs/battery-seed` | Query `battery_seed_events` (`drone_id`, `session_id`, `event_type`, `limit`) |
| `GET` | `/logs/system` | Query `system_logs` (`level`, `limit`) |
| `GET` | `/events` | Read local backup flight events (`type`, `session_id`, `limit`) |
| `POST` | `/events`, `/api/events`, `/events/batch` | Ingest flight events with GPS (auto-fills from `DroneService` if omitted) |

---

## Environment Variables (`backend/.env`)

- `MONGO_ENABLED=true|false`
- `MONGO_URI=mongodb://...`
- `MONGO_DB_NAME=drone_command_center` (also accepts legacy `MONGO_DB`)
- `MONGO_TELEMETRY_INTERVAL_S=1.0`
- `MONGO_FLUSH_INTERVAL_S=2.0`
- `MONGO_TELEMETRY_TTL_DAYS=30`
- `MONGO_SYSTEM_LOG_TTL_DAYS=14`
- `LOW_BATTERY_WARNING_PERCENT=35.0`
- `LOW_BATTERY_CRITICAL_PERCENT=25.0`

Removed legacy settings: `MONGO_SESSIONS_COLLECTION`, `MONGO_TELEMETRY_COLLECTION`, `MONGO_EVENTS_COLLECTION`.

---

## Verification Results

- **Lint:** `ruff check app tests scripts` — passed (0 errors).
- **Tests:** `pytest tests -q` — **235 passed, 0 failed**.
- **Migration (`drone_command_center`):** migrated **2** `flight_sessions`, **1,678** `telemetry_logs`, and **32** GPS-stamped `mavlink_event_logs` (including detected `takeoff`, `rtl`, and `landing` events for `testflight_date_28-11-26_09-56`).
- **Idempotency:** second migration run returned `{'sessions': 0, 'telemetry': 0, 'mavlink_events': 0, 'battery_events': 0}`.
- **Live MongoDB 8.0 checks:** `/db/health`, `/flights`, `/logs/*`, `$nearSphere` geo query, and null-GPS / valid-GPS smoke writes against `2dsphere` + Time Series collections all passed.
