# Drone Command Center Architecture

## Status and scope

This diagram shows the current repository components and telemetry flow. The radio/UDP split and logger already exist. The backend now accepts normalized Pixhawk telemetry over HTTP (`POST /api/telemetry`), computes derived metrics, and publishes live state over `GET /status`, `WS /ws`, and MQTT; MongoDB persistence is implemented behind `MONGO_ENABLED` (off by default until the Docker Mongo container is running).

## System architecture

```mermaid
flowchart LR
    FC[Pixhawk flight controller]
    RADIO[SiK radio telemetry]
    ROUTER[Telemetry router / UDP splitter]
    MP[Mission Planner]
    BACKEND[FastAPI backend]
    DECODE[Decode and validate MAVLink]
    NORMALIZE[Normalize fields and units]
    PROCESS[Derived-metric processors]
    MONGO[(MongoDB)]
    STREAM[WebSocket / MQTT publisher]
    WEB[Web dashboard]
    MOBILE[Mobile app]
    LOGGER[Python flight logger]
    FILES[Flight dataset files<br/>TLOG, merged CSV, summaries]
    CAM[ESP32-CAM / video source]

    FC --> RADIO --> ROUTER
    ROUTER -->|UDP telemetry| MP
    ROUTER -->|UDP telemetry| LOGGER
    LOGGER -->|POST /api/telemetry (normalized JSON)| BACKEND

    BACKEND --> DECODE --> NORMALIZE
    NORMALIZE -->|Observed values| MONGO
    NORMALIZE -->|Values needing calculation| PROCESS
    PROCESS -->|Derived values, marked as estimates| MONGO
    NORMALIZE --> STREAM
    PROCESS --> STREAM
    STREAM --> WEB
    STREAM --> MOBILE
    WEB -->|Historical/session queries| BACKEND
    MOBILE -->|Historical/session queries| BACKEND
    MONGO --> BACKEND

    LOGGER --> FILES
    FILES -. optional completed-session JSON upload .-> BACKEND
    CAM -. video stream, independent of MAVLink telemetry .-> WEB
```

## Runtime data flow

1. The Pixhawk sends MAVLink telemetry over the radio link.
2. The telemetry router splits/forwards the stream so Mission Planner and other consumers can receive it independently. The logger normalizes merged flight data and posts it to the backend over HTTP (`POST /api/telemetry`); a direct MAVLink-to-backend live path can be added later without changing the ingestion schema.
3. The backend decodes, validates, and normalizes incoming messages, preserving timestamps, source/session identity, and units.
4. Values that need no derivation are persisted and published after validation/normalization. Values that depend on history (such as battery prediction) pass through a dedicated, testable processor first.
5. The backend persists both observations and derived values in MongoDB and publishes live updates to clients over WebSocket or MQTT. Persistence and live delivery are separate responsibilities.
6. The frontend uses the live stream for current values and backend API queries for historical/session data. It does not connect directly to MongoDB.

## MongoDB data direction

MongoDB is the selected database for this project. A practical starting model is:

- `flight_sessions`: one document per flight, containing session metadata and summary.
- `telemetry_samples`: timestamped observations keyed by session, suitable for range queries and replay. Keep stable fields such as `session_id` and timestamp explicit; retain evolving MAVLink fields in flexible subdocuments where appropriate.
- `flight_events`: discrete events such as drop attempts, mode changes, and warnings, associated with a session and timestamp.
- Derived values should be clearly separated/named as estimates or computed metrics; do not replace the original observed values.

Add indexes around expected access patterns, especially session identity and timestamp. Consider MongoDB time-series collections if sustained ingest volume and retention/query behavior justify them; the logger's default merged rate is 1 Hz, so a specialized collection should be chosen based on measured needs rather than assumed necessity.

### Local MongoDB with Docker Compose

The root `docker-compose.yml` starts MongoDB with authentication, a persistent named volume, and a host port bound only to `127.0.0.1`. Start it with:

```powershell
Copy-Item .env.example .env
# Edit .env and replace MONGO_ROOT_PASSWORD with a strong password.
docker compose up -d mongodb
```

For the backend running directly on the host, copy `backend/.env.example` to `backend/.env` and use the same username/password configured in the root `.env`. The backend connection URI uses `127.0.0.1`; if the backend later runs as a Compose service, use the Compose hostname `mongodb` instead. Do not commit either `.env` file.

## Current logger artifacts

The logger is currently a flight dataset collector and post-flight analysis tool. It writes session files under `iot/logger/log_output/`:

- `flight.tlog`: raw MAVLink log.
- `by_message/*.csv`: per-message-type records at the received rate.
- `merged.csv`: latest merged fields at the configured rate (1 Hz by default).
- `summary.csv` and `flight_summary.json`: message and flight summaries.

The logger has a manual completed-session JSON uploader (`POST /dataset/flights`) and a normalized telemetry sender (`json_sender.py` -> `POST /api/telemetry`) for replaying `merged.csv` into the backend. The uploader sends selected summary/merged dataset JSON; it does not send raw `.tlog` or all per-message CSVs.

## Repository components

| Component | Location | Responsibility |
|---|---|---|
| Backend API | `backend/app/` | FastAPI HTTP/WebSocket API, drone services, MQTT integration, telemetry ingest/derived metrics, and optional MongoDB persistence |
| Web dashboard | `web/` | Browser UI consuming backend APIs and live updates |
| Mobile app | `mobile/` | Mobile client for backend status and controls |
| IoT logger | `iot/logger/` | MAVLink recording, dataset collection, summaries, and manual session upload |
| Telemetry router | `iot/logger/telemetry_router.py` | Serial telemetry forwarding/splitting for Mission Planner and logger |
| API contracts | `contracts/`, `docs/api-contract.md` | Shared request/response payload definitions and protocol documentation |

## Architectural constraints

- The backend should be the only component that directly accesses MongoDB; clients receive data through backend APIs and streams.
- Keep MAVLink ingestion, normalization, derived calculations, persistence, and publishing behind separate interfaces so they can be tested and changed independently.
- Every sample/event should carry its source/session association and appropriate timestamp. Respect the timestamp source and units explicitly.
- Do not present missing or invalid values as real measurements. Battery prediction and similar history-dependent values are estimates and must be labeled accordingly.
- Keep the logger's dataset collection flow distinct from the backend's live stream flow; they serve related but different use cases.
- ESP32-CAM video is a separate stream/source, not a MAVLink telemetry field. Correlate it with flight data only when timestamps and integration support are available.
