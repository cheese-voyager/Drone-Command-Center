"""Unit & integration test untuk layer MongoDB, LogService, dan endpoint /flights + /logs."""
from __future__ import annotations

import logging
import time
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.core.logger import ROOT_LOGGER_NAME, get_logger
from app.db import (
    ALL_COLLECTIONS,
    COL_BATTERY_SEED,
    COL_COMMAND_LOGS,
    COL_DROP_LOGS,
    COL_FLIGHT_SESSIONS,
    COL_MAVLINK_EVENTS,
    COL_SYSTEM_LOGS,
    COL_TELEMETRY,
    FlightSessionTracker,
    LogService,
    MongoDatabase,
    build_drop_doc,
)
from app.main import create_app
from app.schemas import BatteryConfig, DropRecord
from app.schemas.status import DroneStatus, SeedStatus, StatusMessage, TimeInfo
from app.services.battery_service import BatteryService
from app.services.config_store import ConfigStore
from tests.mocks.fake_mavlink import FakeMavlinkLink, global_position, heartbeat, sys_status
from tests.mocks.fake_mongo import FakeDatabase
from tests.mocks.fake_mqtt import FakeMqttClient


def _make_status(
    *,
    ts: datetime,
    connected: bool = True,
    armed: bool = True,
    lat: float | None = -6.8972,
    lon: float | None = 107.6364,
    alt: float | None = 15.0,
    speed: float | None = 5.0,
    remaining_seeds: int = 100,
    messages: list[StatusMessage] | None = None,
) -> DroneStatus:
    return DroneStatus(
        connected=connected,
        mode="GUIDED",
        armed=armed,
        lat=lat,
        lon=lon,
        alt=alt,
        speed=speed,
        battery=BatteryConfig(capacity_mah=8000, cells=6).model_dump()
        | {
            "used_mah": 100.0,
            "remaining_mah": 7900.0,
            "remaining_percent": 98.8,
            "low": False,
        },
        seed=SeedStatus(loaded=100, dropped=100 - remaining_seeds, remaining=remaining_seeds),
        time=TimeInfo(utc=ts),
        messages=messages or [],
    )


def test_mongo_database_ensure_indexes_creates_timeseries_and_indexes():
    fake_db = FakeDatabase()
    mongo = MongoDatabase(None, "test_db", database=fake_db)

    assert mongo.connect() is True
    assert COL_TELEMETRY in fake_db.created_meta
    assert "timeseries" in fake_db.created_meta[COL_TELEMETRY]
    assert fake_db.created_meta[COL_TELEMETRY]["timeseries"]["timeField"] == "ts"

    for col in ALL_COLLECTIONS:
        assert len(fake_db[col].indexes) >= 1


def test_mongo_database_handles_missing_uri_gracefully():
    mongo = MongoDatabase(None, "test_db")
    assert mongo.connect() is False
    assert mongo.ping() is False
    assert mongo.last_error is not None


def test_flight_session_tracker_lifecycle():
    now_mono = [100.0]
    tracker = FlightSessionTracker(
        "drone1", idle_timeout_s=10.0, min_duration_s=5.0, clock=lambda: now_mono[0]
    )
    t0 = datetime(2026, 12, 8, 1, 0, 0, tzinfo=timezone.utc)

    act1, doc1 = tracker.ingest(_make_status(ts=t0, armed=True, lat=-6.897, lon=107.636, alt=10.0))
    assert act1 == "upsert"
    assert doc1 is not None
    assert doc1["status"] == "active"

    now_mono[0] = 110.0
    act2, doc2 = tracker.ingest(
        _make_status(
            ts=t0 + timedelta(seconds=10),
            armed=True,
            lat=-6.898,
            lon=107.637,
            alt=22.0,
            speed=8.0,
            remaining_seeds=95,
        )
    )
    assert act2 == "upsert"
    assert doc2 is not None
    assert doc2["duration_s"] == 10.0
    assert doc2["distance_km"] > 0.0
    assert doc2["max_alt_m"] == 22.0
    assert doc2["seeds_used"] == 5

    dropped_doc = tracker.record_drop(1)
    assert dropped_doc is not None
    assert dropped_doc["drop_count"] == 1

    # Disarm & tunggu melewati idle_timeout_s
    now_mono[0] = 115.0
    assert tracker.ingest(_make_status(ts=t0 + timedelta(seconds=15), armed=False)) == (None, None)

    now_mono[0] = 121.0
    act_end, doc_end = tracker.ingest(_make_status(ts=t0 + timedelta(seconds=21), armed=False))
    assert act_end == "complete"
    assert doc_end is not None
    assert doc_end["status"] == "completed"
    assert tracker.active_session_id is None


def test_build_drop_doc_skips_location_when_gps_null():
    with_gps = build_drop_doc(
        DropRecord(time=1700000000.0, lat=-6.9, lon=107.6, thrust=60.0, duration=1.5),
        "drone1",
        "sess-1",
    )
    assert with_gps["location"] == {"type": "Point", "coordinates": [107.6, -6.9]}

    no_gps = build_drop_doc(
        DropRecord(time=1700000000.0, lat=None, lon=None, thrust=60.0, duration=1.5),
        "drone1",
        None,
    )
    assert "location" not in no_gps


def test_log_service_deduplicates_statustext_and_captures_warnings():
    fake_db = FakeDatabase()
    mongo = MongoDatabase(None, "test_db", database=fake_db)
    logs = LogService(
        mongo, enabled=True, sample_interval_s=0.0, flush_interval_s=5.0, session_min_duration_s=0.0
    )
    logs.start()
    try:
        t0 = datetime(2026, 12, 8, 2, 0, 0, tzinfo=timezone.utc)
        msg = StatusMessage(time=t0, severity=4, text="PreArm: Compass not calibrated", component=1)
        snap = _make_status(ts=t0, messages=[msg])
        # Panggil 2x dengan STATUSTEXT yang sama -> harus masuk 1x saja
        logs.ingest_status_once(snap)
        logs.ingest_status_once(snap)

        # Log warning aplikasi harus terekam, sedangkan logger seeder.db.* diabaikan
        get_logger("test_component").warning("Koneksi lambat")
        get_logger("db.internal").warning("Harus diabaikan agar tidak rekursif")

        written = logs.flush_once()
        # 2 telemetry + 1 flight_session upsert + 1 mavlink_event + 1 system_log
        assert written >= 4
    finally:
        logs.stop()

    assert fake_db[COL_TELEMETRY].count_documents() == 2
    assert fake_db[COL_MAVLINK_EVENTS].count_documents() == 1
    assert fake_db[COL_MAVLINK_EVENTS].find_one()["is_failsafe"] is True
    assert fake_db[COL_SYSTEM_LOGS].count_documents() == 1
    # Pastikan handler dibersihkan saat stop()
    root_handlers = logging.getLogger(ROOT_LOGGER_NAME).handlers
    assert all(type(h).__name__ != "_SystemLogHandler" for h in root_handlers)


def test_disabled_mongo_returns_503_on_log_queries(client):
    health = client.get("/db/health")
    assert health.status_code == 200
    assert health.json()["enabled"] is False

    res = client.get("/flights")
    assert res.status_code == 503
    assert res.json()["code"] == "db_unavailable"


def test_end_to_end_rest_and_mqtt_logs_endpoints(make_settings, tmp_path):
    fake_db = FakeDatabase()
    mongo = MongoDatabase(None, "test_db", database=fake_db)
    fake_link = FakeMavlinkLink()
    mqtt_clients: list[FakeMqttClient] = []

    def mqtt_factory(client_id: str) -> FakeMqttClient:
        c = FakeMqttClient(client_id)
        mqtt_clients.append(c)
        return c

    settings = make_settings(
        mongo_enabled=True,
        mongo_telemetry_interval_s=0.0,
        mongo_flush_interval_s=10.0,
        mqtt_enabled=True,
    )
    app = create_app(
        settings,
        link_factory=lambda conn: fake_link,
        mqtt_factory=mqtt_factory,
        mongo_db=mongo,
    )

    with TestClient(app) as client:
        container = app.state.container
        container.logs._tracker._min_duration_s = 0.0
        drone = container.drone
        drone.attach_link(fake_link)
        drone.handle_message(heartbeat(armed=True))
        drone.handle_message(global_position(lat=-6.8972, lon=107.6364, relative_alt_m=18.0))
        drone.handle_message(sys_status(voltage_v=22.5, current_a=14.0))

        # Rekam snapshot telemetri & mulai flight session
        container.logs.ingest_status_once(drone.get_status())

        # REST: atur baterai, isi benih, konfigurasi drop singkat, drop sukses, dan tes gagal
        assert (
            client.post("/battery", json={"capacity_mah": 12000, "cells": 6}).status_code == 200
        )
        assert client.post("/seed/load", json={"loaded": 10}).status_code == 200
        assert (
            client.post("/drop/config", json={"thrust_percent": 60, "duration_s": 0.05}).status_code
            == 200
        )
        assert client.post("/drop").status_code == 200
        # Tunggu pulse 50ms selesai agar thruster tidak sedang busy
        for _ in range(100):
            if not container.thruster.busy:
                break
            time.sleep(0.01)

        err_resp = client.post(
            "/thruster/test", json={"target": "motor_1", "thrust_percent": 15, "duration_s": 1}
        )
        assert err_resp.status_code == 400
        assert err_resp.json()["code"] == "drone_armed"

        # MQTT: kirim perintah drop dengan request_id
        mqtt_client = mqtt_clients[0]
        mqtt_client.simulate_connect()
        mqtt_client.send("seeder/drone1/cmd/drop", '{"request_id": "ui-99"}')
        # Tunggu worker MQTT memproses
        deadline = 0
        while (
            fake_db[COL_COMMAND_LOGS].count_documents({"channel": "mqtt"}) == 0 and deadline < 100
        ):
            container.logs.flush_once()
            time.sleep(0.01)
            deadline += 1

        flushed = client.post("/db/flush")
        assert flushed.status_code == 200

        # Verifikasi endpoint read
        health = client.get("/db/health").json()
        assert health["enabled"] is True
        assert health["connected"] is True

        flights = client.get("/flights").json()
        assert len(flights) == 1
        sid = flights[0]["id"]
        assert flights[0]["drop_count"] >= 1

        assert client.get(f"/flights/{sid}").status_code == 200
        assert client.get("/flights/tidak-ada").status_code == 404

        telemetry = client.get(f"/logs/telemetry?session_id={sid}").json()
        assert len(telemetry) == 1

        drops = client.get("/logs/drops").json()
        assert len(drops) >= 1

        cmds = client.get("/logs/commands").json()
        assert any(c["cmd"] == "thruster-test" and c["ok"] is False for c in cmds)
        assert any(c["cmd"] == "drop" and c["ok"] is True for c in cmds)

        events = client.get("/logs/battery-seed").json()
        assert {e["event_type"] for e in events} >= {"battery_reset", "seed_load"}

        # Pastikan shutdown mem-flush sisa data cleanly
    assert fake_db[COL_DROP_LOGS].count_documents() >= 2
    assert fake_db[COL_BATTERY_SEED].count_documents() >= 2
    assert fake_db[COL_COMMAND_LOGS].count_documents() >= 4
    assert fake_db[COL_FLIGHT_SESSIONS].find_one()["status"] == "completed"


def test_drop_succeeds_even_when_mongo_is_offline(tmp_path):
    """Kegagalan MongoDB tidak boleh menggagalkan drop benih."""
    broken_mongo = MongoDatabase(None, "test_db")  # tidak punya URI -> connect() False
    logs = LogService(broken_mongo, enabled=True, sample_interval_s=0.0, flush_interval_s=10.0)
    logs.on_drop(DropRecord(time=1700000000.0, lat=-6.9, lon=107.6, thrust=60.0, duration=1.5))
    assert logs.flush_once() == 0
    assert logs.stats()["dropped_total"] == 1
    assert ConfigStore(tmp_path / "cfg.json") is not None
    assert BatteryService(ConfigStore(tmp_path / "cfg2.json")) is not None
