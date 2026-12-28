"""Tes detektor event penerbangan ber-GPS, backup events.json, API /events, dan migrasi schema."""
from __future__ import annotations

import json
import time

import pytest
from fastapi.testclient import TestClient

from app.db import (
    COL_BATTERY_SEED,
    COL_DROP_LOGS,
    COL_FLIGHT_SESSIONS,
    COL_MAVLINK_EVENTS,
    COL_TELEMETRY,
    MongoDatabase,
)
from app.main import create_app
from scripts.migrate_to_dbdev_schema import migrate_database
from tests.mocks.fake_mavlink import (
    FakeMavlinkLink,
    battery_status,
    global_position,
    gps_raw,
    heartbeat,
    mission_item_reached,
    status_text,
)
from tests.mocks.fake_mongo import FakeDatabase


def test_drop_with_and_without_gps_fix_records_gps_and_backup(make_settings, wait_until):
    fake_db = FakeDatabase()
    mongo = MongoDatabase(None, "test_db", database=fake_db)
    fake_link = FakeMavlinkLink()
    settings = make_settings(
        mongo_enabled=True,
        mongo_telemetry_interval_s=0.0,
        mongo_flush_interval_s=10.0,
    )
    app = create_app(settings, link_factory=lambda conn: fake_link, mongo_db=mongo)

    with TestClient(app) as client:
        container = app.state.container
        drone = container.drone
        drone.attach_link(fake_link)
        drone.handle_message(heartbeat(armed=True))

        client.post("/seed/load", json={"loaded": 5})
        client.post("/drop/config", json={"thrust_percent": 60, "duration_s": 0.02})

        # 1. Drop tanpa GPS fix (belum ada koordinat)
        r_no_gps = client.post("/drop")
        assert r_no_gps.status_code == 200
        body1 = r_no_gps.json()
        assert body1["lat"] is None and body1["lon"] is None
        assert body1["gps_fix"] is False
        assert body1["seeds_remaining"] == 4
        assert wait_until(lambda: not container.thruster.busy)

        # 2. Drop dengan GPS fix_type=1 (no fix) walaupun koordinat dikirim -> harus tetap null
        drone.handle_message(gps_raw(fix_type=1, satellites=3))
        drone.handle_message(global_position(-6.9175, 107.6191, 15.0))
        r_bad_fix = client.post("/drop")
        assert r_bad_fix.status_code == 200
        assert r_bad_fix.json()["gps_fix"] is False
        assert r_bad_fix.json()["lat"] is None
        assert wait_until(lambda: not container.thruster.busy)

        # 3. Drop dengan GPS 3D fix (fix_type=3)
        drone.handle_message(gps_raw(fix_type=3, satellites=12))
        drone.handle_message(global_position(-6.9175, 107.6191, 15.0))
        r_ok = client.post("/drop")
        assert r_ok.status_code == 200
        body3 = r_ok.json()
        assert body3["gps_fix"] is True
        assert body3["lat"] == pytest.approx(-6.9175)
        assert body3["lon"] == pytest.approx(107.6191)
        assert body3["alt"] == pytest.approx(15.0)
        assert body3["seeds_remaining"] == 2
        assert wait_until(lambda: not container.thruster.busy)

        client.post("/db/flush")

        # Cek MongoDB drop_logs
        drop_docs = client.get("/logs/drops").json()
        assert len(drop_docs) == 3
        with_fix = [d for d in drop_docs if d["gps_fix"] is True]
        without_fix = [d for d in drop_docs if d["gps_fix"] is False]
        assert len(with_fix) == 1
        assert len(without_fix) == 2
        assert with_fix[0]["location"] == {
            "type": "Point",
            "coordinates": [107.6191, -6.9175],
        }
        assert all(d.get("location") is None for d in without_fix)
        # Di raw fake_db, dokumen tanpa fix tidak punya key "location" (2dsphere sparse)
        raw_no_fix = [d for d in fake_db[COL_DROP_LOGS].docs if not d["gps_fix"]]
        assert all("location" not in d for d in raw_no_fix)

        # Cek backup lokal drops.json dan events.json
        saved_drops = json.loads(settings.drops_path.read_text(encoding="utf-8"))
        assert len(saved_drops) == 3
        saved_events = json.loads(settings.events_path.read_text(encoding="utf-8"))
        drop_events = [e for e in saved_events if e["type"] == "drop"]
        assert len(drop_events) == 3


def test_live_mavlink_flight_event_detectors_and_35_25_battery_thresholds(make_settings):
    fake_db = FakeDatabase()
    mongo = MongoDatabase(None, "test_db", database=fake_db)
    fake_link = FakeMavlinkLink()
    fake_link.flightmode = "AUTO"
    settings = make_settings(
        mongo_enabled=True,
        mongo_telemetry_interval_s=0.0,
        mongo_flush_interval_s=10.0,
    )
    app = create_app(settings, link_factory=lambda conn: fake_link, mongo_db=mongo)

    with TestClient(app) as client:
        drone = app.state.container.drone
        drone.attach_link(fake_link)

        # Arm di tanah (0.2m) -> belum takeoff
        drone.handle_message(gps_raw(fix_type=3, satellites=14))
        drone.handle_message(global_position(-6.8960, 107.6350, 0.2))
        drone.handle_message(heartbeat(armed=True))
        assert client.get("/events?type=takeoff").json() == []

        # Naik ke 3.5m -> takeoff terdeteksi dengan GPS
        drone.handle_message(global_position(-6.8961, 107.6351, 3.5))
        takeoffs = client.get("/events?type=takeoff").json()
        assert len(takeoffs) == 1
        assert takeoffs[0]["gps_fix"] is True
        assert takeoffs[0]["lat"] == pytest.approx(-6.8961)
        assert takeoffs[0]["alt"] == pytest.approx(3.5)

        # Waypoint #2 tercapai
        drone.handle_message(global_position(-6.8965, 107.6355, 12.0))
        drone.handle_message(mission_item_reached(seq=2))
        wps = client.get("/events?type=waypoint_reached").json()
        assert len(wps) == 1
        assert wps[0]["data"]["seq"] == 2
        assert wps[0]["lat"] == pytest.approx(-6.8965)

        # Baterai 36% -> belum warning (threshold 35%)
        drone.handle_message(battery_status(remaining=36))
        assert client.get("/events?type=low_battery").json() == []

        # Baterai 35% -> warning!
        drone.handle_message(battery_status(remaining=35))
        low_b = client.get("/events?type=low_battery").json()
        assert len(low_b) == 1
        assert low_b[0]["data"]["level"] == "warning"
        assert low_b[0]["data"]["threshold_percent"] == 35.0
        assert low_b[0]["lat"] == pytest.approx(-6.8965)

        # Baterai 25% -> critical!
        drone.handle_message(global_position(-6.8968, 107.6358, 11.0))
        drone.handle_message(battery_status(remaining=25))
        low_b = client.get("/events?type=low_battery").json()
        assert len(low_b) == 2
        assert low_b[0]["data"]["level"] == "critical"
        assert low_b[0]["data"]["threshold_percent"] == 25.0
        assert low_b[0]["lat"] == pytest.approx(-6.8968)

        # Failsafe STATUSTEXT + transisi mode ke RTL
        drone.handle_message(status_text("Failsafe: Battery low", severity=4))
        fake_link.flightmode = "RTL"
        drone.handle_message(heartbeat(armed=True))
        assert len(client.get("/events?type=failsafe").json()) == 1
        rtls = client.get("/events?type=rtl").json()
        assert len(rtls) == 1
        assert rtls[0]["data"]["previous_mode"] == "AUTO"

        # Landing & disarm
        drone.handle_message(global_position(-6.8960, 107.6350, 0.1))
        drone.handle_message(heartbeat(armed=False))
        landings = client.get("/events?type=landing").json()
        assert len(landings) == 1
        assert landings[0]["lat"] == pytest.approx(-6.8960)

        client.post("/db/flush")

        # Cek MongoDB mavlink_event_logs & battery_seed_events
        mav_types = {d["event_type"] for d in fake_db[COL_MAVLINK_EVENTS].docs}
        assert {"takeoff", "waypoint_reached", "rtl", "landing"} <= mav_types
        batt_types = {d["event_type"] for d in fake_db[COL_BATTERY_SEED].docs}
        assert {"low_battery_warning", "low_battery_critical"} <= batt_types

        # Pastikan backup events.json tersimpan di disk
        disk_events = json.loads(settings.events_path.read_text(encoding="utf-8"))
        assert {e["type"] for e in disk_events} >= {
            "takeoff",
            "waypoint_reached",
            "low_battery",
            "failsafe",
            "rtl",
            "landing",
        }


def test_http_post_events_endpoint_and_auto_gps_fill(make_settings):
    fake_db = FakeDatabase()
    mongo = MongoDatabase(None, "test_db", database=fake_db)
    fake_link = FakeMavlinkLink()
    settings = make_settings(
        mongo_enabled=True,
        mongo_telemetry_interval_s=0.0,
        mongo_flush_interval_s=10.0,
    )
    app = create_app(settings, link_factory=lambda conn: fake_link, mongo_db=mongo)

    with TestClient(app) as client:
        # 1. POST /events dengan koordinat eksplisit
        r1 = client.post(
            "/events",
            json={
                "type": "waypoint_reached",
                "session_id": "s-ext",
                "lat": -6.891,
                "lon": 107.761,
                "alt": 20.0,
                "data": {"seq": 4},
            },
        )
        assert r1.status_code == 201
        assert r1.json()["gps_fix"] is True
        assert r1.json()["location"] == {"type": "Point", "coordinates": [107.761, -6.891]}

        # 2. POST /api/events tanpa koordinat -> ambil otomatis dari DroneService
        drone = app.state.container.drone
        drone.attach_link(fake_link)
        drone.handle_message(gps_raw(fix_type=3, satellites=10))
        drone.handle_message(global_position(-6.900, 107.600, 9.5))
        r2 = client.post("/api/events", json={"type": "rtl", "data": {"mode": "RTL"}})
        assert r2.status_code == 200
        assert r2.json()["lat"] == pytest.approx(-6.900)
        assert r2.json()["gps_fix"] is True

        # 3. POST /events/batch termasuk koordinat (0, 0) -> dinormalisasi ke null + gps_fix=False
        r3 = client.post(
            "/events/batch",
            json={
                "events": [
                    {
                        "type": "drop",
                        "lat": 0.0,
                        "lon": 0.0,
                        "data": {"thrust": 50, "duration": 1.0},
                    }
                ]
            },
        )
        assert r3.status_code == 201
        assert r3.json()[0]["gps_fix"] is False
        assert r3.json()[0]["lat"] is None
        assert r3.json()[0]["location"] is None

        client.post("/db/flush")
        assert fake_db[COL_DROP_LOGS].count_documents() == 1
        assert fake_db[COL_MAVLINK_EVENTS].count_documents() >= 2


def test_migration_script_is_idempotent_and_preserves_sessions(make_settings):
    fake_db = FakeDatabase()
    settings = make_settings()

    # Isi data format lama (`process`)
    fake_db[COL_FLIGHT_SESSIONS].create_index("session_id", unique=True)
    fake_db[COL_FLIGHT_SESSIONS].insert_many(
        [
            {
                "session_id": "legacy_flight_01",
                "start_time": "2026-11-28T09:56:40.644",
                "end_time": "2026-11-28T09:57:00.644",
                "duration_s": 20.0,
                "distance_traveled_m": 50.0,
                "flight_modes": ["STABILIZE", "AUTO", "RTL"],
                "sample_count": 3,
                "armed_sample_count": 2,
            }
        ]
    )
    fake_db["telemetry_samples"].insert_many(
        [
            {
                "session_id": "legacy_flight_01",
                "source": "pixhawk_logger",
                "timestamp": "2026-11-28T09:56:40.644",
                "elapsed_s": 0.0,
                "data": {
                    "armed": False,
                    "flight_mode": "STABILIZE",
                    "latitude": -6.8964,
                    "longitude": 107.6354,
                    "altitude_relative_m": 0.1,
                    "gps_fix_type": 3,
                    "battery_percentage": 36.0,
                },
            },
            {
                "session_id": "legacy_flight_01",
                "source": "pixhawk_logger",
                "timestamp": "2026-11-28T09:56:50.644",
                "elapsed_s": 10.0,
                "data": {
                    "armed": True,
                    "flight_mode": "AUTO",
                    "latitude": -6.8965,
                    "longitude": 107.6355,
                    "altitude_relative_m": 5.0,
                    "gps_fix_type": 3,
                    "battery_percentage": 34.0,
                    "mission_seq": 1,
                },
            },
            {
                "session_id": "legacy_flight_01",
                "source": "pixhawk_logger",
                "timestamp": "2026-11-28T09:57:00.644",
                "elapsed_s": 20.0,
                "data": {
                    "armed": True,
                    "flight_mode": "AUTO",
                    "latitude": -6.8966,
                    "longitude": 107.6356,
                    "altitude_relative_m": 6.0,
                    "gps_fix_type": 3,
                    "battery_percentage": 24.0,
                    "mission_seq": 2,
                },
            },
        ]
    )

    first = migrate_database(fake_db, settings)
    assert first["sessions"] == 1
    assert first["telemetry"] == 3
    # arm_state_changed, flight_mode_changed, takeoff, waypoint_reached
    assert first["mavlink_events"] >= 3
    assert first["battery_events"] == 2  # 34% warning + 24% critical

    # Jalankan kedua kali -> idempotent (0 duplikat)
    second = migrate_database(fake_db, settings)
    assert second == {"sessions": 0, "telemetry": 0, "mavlink_events": 0, "battery_events": 0}
    assert fake_db[COL_TELEMETRY].count_documents() == 3
    sess = fake_db[COL_FLIGHT_SESSIONS].find_one({"id": "legacy_flight_01"})
    assert sess is not None
    assert sess["max_alt_m"] == pytest.approx(6.0)
    assert time.time() > 0
