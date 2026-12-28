import math

import pytest
from fastapi.testclient import TestClient

from app.db import (
    COL_BATTERY_SEED,
    COL_FLIGHT_SESSIONS,
    COL_MAVLINK_EVENTS,
    COL_TELEMETRY,
    MongoDatabase,
)
from app.main import create_app
from tests.mocks.fake_mongo import FakeDatabase


def _sample(**overrides) -> dict:
    base = {
        "session_id": "testflight_date_13-12-26_11-49",
        "timestamp": "2026-12-13T11:49:46.200",
        "elapsed_s": 6.0,
        "armed": False,
        "flight_mode": "LOITER",
        "latitude": -6.8924947,
        "longitude": 107.7653858,
        "altitude_relative_m": 0.59,
        "home_latitude": -6.8924923,
        "home_longitude": 107.7653860,
        "groundspeed_ms": 0.0,
        "battery_percentage": -1,
        "battery_voltage_v": 0.0,
        "battery_current_a": -0.01,
        "radio_rssi": 125,
        "rc_rssi": 255,
        "gps_fix_type": 3,
        "satellites_visible": 30,
        "pitch_rad": math.radians(2.0),
        "roll_rad": math.radians(-1.0),
        "yaw_rad": math.radians(90.0),
    }
    base.update(overrides)
    return base


def _mongo_app(make_settings) -> tuple[FakeDatabase, TestClient]:
    fake_db = FakeDatabase()
    mongo = MongoDatabase(None, "test_db", database=fake_db)
    settings = make_settings(
        mongo_enabled=True,
        mongo_telemetry_interval_s=0.0,
        mongo_flush_interval_s=10.0,
    )
    app = create_app(settings, mongo_db=mongo)
    return fake_db, TestClient(app)


def test_unbounded_text_and_list_fields_rejected(client):
    assert client.post("/api/telemetry", json=_sample(statustext="x" * 2001)).status_code == 422
    assert (
        client.post("/api/telemetry", json=_sample(servo_outputs=[1500] * 17)).status_code == 422
    )
    assert client.post("/api/telemetry", json=_sample(rc_channels=[1500] * 17)).status_code == 422


def test_speed_metrics_and_moving_threshold(client):
    batch = {
        "samples": [
            _sample(elapsed_s=1.0, armed=False, groundspeed_ms=5.0),
            _sample(elapsed_s=2.0, armed=True, groundspeed_ms=0.2),
            _sample(elapsed_s=3.0, armed=True, groundspeed_ms=1.0),
            _sample(elapsed_s=4.0, armed=True, groundspeed_ms=3.0),
        ]
    }
    r = client.post("/api/telemetry", json=batch)
    assert r.status_code == 200
    body = r.json()
    assert body["accepted"] == 4
    d = body["latest_derived"]
    assert d["average_speed_ms"] == pytest.approx((0.2 + 1.0 + 3.0) / 3, rel=1e-3)
    assert d["peak_speed_ms"] == pytest.approx(5.0)
    assert d["lowest_moving_speed_ms"] == pytest.approx(1.0)


def test_home_preserved_across_reboot_and_distance_calculated(client):
    batch = {
        "samples": [
            _sample(
                elapsed_s=1.0,
                latitude=-6.8924923,
                longitude=107.7653860,
                home_latitude=-6.8924923,
                home_longitude=107.7653860,
            ),
            _sample(
                elapsed_s=2.0,
                latitude=-6.8915923,
                longitude=107.7653860,
                home_latitude=-6.8915923,
                home_longitude=107.7653860,
            ),
        ]
    }
    r = client.post("/api/telemetry", json=batch)
    assert r.status_code == 200
    d = r.json()["latest_derived"]
    assert d["home_latitude"] == pytest.approx(-6.8924923)
    assert d["home_longitude"] == pytest.approx(107.7653860)
    assert 95.0 < d["distance_from_home_m"] < 105.0
    assert d["distance_traveled_m"] == pytest.approx(d["distance_from_home_m"], abs=0.5)


def test_signal_separation_and_invalid_255_handling(client):
    r1 = client.post(
        "/api/telemetry",
        json=_sample(radio_rssi=152, rc_rssi=255),
    )
    assert r1.status_code == 200
    d1 = r1.json()["latest_derived"]
    assert d1["radio_rssi_dbm"] == pytest.approx(-47.0)
    assert d1["radio_signal_status"] == "strong"
    assert d1["rc_rssi_pct"] is None
    assert d1["rc_signal_status"] == "unknown"

    r2 = client.post(
        "/api/telemetry",
        json=_sample(radio_rssi=255, rc_rssi=127),
    )
    d2 = r2.json()["latest_derived"]
    assert d2["radio_rssi_dbm"] is None
    assert d2["radio_signal_status"] == "unknown"
    assert d2["rc_rssi_pct"] == pytest.approx(50.0)
    assert d2["rc_signal_status"] == "medium"


def test_battery_prediction_from_pixhawk_percentage(client):
    r0 = client.post("/api/telemetry", json=_sample(elapsed_s=1.0, battery_percentage=-1))
    assert r0.json()["latest_derived"]["battery_estimated_minutes_left"] is None

    client.post(
        "/api/telemetry",
        json=_sample(session_id="batt_s", elapsed_s=0.0, battery_percentage=100.0),
    )
    r1 = client.post(
        "/api/telemetry",
        json=_sample(session_id="batt_s", elapsed_s=60.0, battery_percentage=90.0),
    )
    assert r1.json()["latest_derived"]["battery_estimated_minutes_left"] == pytest.approx(9.0)


def test_websocket_serializes_nan_telemetry_as_null(client):
    body = '{"session_id":"nan_ws","vibration_y":NaN,"groundspeed_ms":1.0}'
    r = client.post("/api/telemetry", content=body, headers={"content-type": "application/json"})
    assert r.status_code == 200

    with client.websocket_connect("/ws") as ws:
        raw = ws.receive_text()

    assert '"vibration_y":NaN' not in raw
    assert '"vibration_y":null' in raw


def test_ingest_updates_drone_status_and_persists_to_dbdev_collections(make_settings):
    fake_db, tc = _mongo_app(make_settings)
    with tc as client:
        r = client.post(
            "/api/telemetry",
            json={
                "samples": [
                    _sample(
                        elapsed_s=1.0,
                        armed=False,
                        flight_mode="STABILIZE",
                        groundspeed_ms=0.0,
                        battery_percentage=40.0,
                        battery_voltage_v=22.4,
                        battery_current_a=8.5,
                        servo_outputs=[1100, 1200, 1500, 2000],
                    ),
                    _sample(
                        elapsed_s=2.0,
                        armed=True,
                        flight_mode="LOITER",
                        altitude_relative_m=2.5,
                        groundspeed_ms=2.5,
                        battery_percentage=34.0,
                        battery_voltage_v=22.2,
                        battery_current_a=12.0,
                        statustext="Arming motors",
                        servo_outputs=[1500, 1500, 1500, 1500],
                    ),
                ]
            },
        )
        assert r.status_code == 200

        status = client.get("/status").json()
        assert status["connected"] is True
        assert status["armed"] is True
        assert status["mode"] == "LOITER"
        assert status["speed"] == pytest.approx(2.5)
        assert status["voltage"] == pytest.approx(22.2)
        assert status["current"] == pytest.approx(12.0)
        assert status["motors"][0]["pwm"] == 1500
        assert status["motors"][0]["percent"] == pytest.approx(50.0)
        assert status["telemetry"]["session_id"] == "testflight_date_13-12-26_11-49"
        assert status["telemetry"]["flight_mode"] == "LOITER"
        assert status["telemetry"]["servo_outputs"] == [1500, 1500, 1500, 1500]
        assert status["telemetry"]["rc_rssi"] is None
        assert status["derived"]["peak_speed_ms"] == pytest.approx(2.5)
        assert status["derived"]["average_speed_ms"] == pytest.approx(2.5)

        assert fake_db[COL_TELEMETRY].count_documents() == 2
        tel_doc = fake_db[COL_TELEMETRY].docs[-1]
        assert tel_doc["meta"]["session_id"] == "testflight_date_13-12-26_11-49"
        assert tel_doc["lat"] == pytest.approx(-6.8924947)
        assert tel_doc["lon"] == pytest.approx(107.7653858)
        assert tel_doc["speed"] == pytest.approx(2.5)
        assert tel_doc["mode"] == "LOITER"
        assert tel_doc["motors_pwm"] == [1500, 1500, 1500, 1500]
        assert tel_doc["extra"]["derived"]["peak_speed_ms"] == pytest.approx(2.5)

        assert fake_db[COL_FLIGHT_SESSIONS].count_documents() == 1
        sess = fake_db[COL_FLIGHT_SESSIONS].docs[0]
        assert sess["id"] == "testflight_date_13-12-26_11-49"
        assert sess["sample_count"] == 2
        assert sess["max_alt_m"] == pytest.approx(2.5)
        assert sess["battery_start_percent"] == pytest.approx(40.0)
        assert sess["battery_end_percent"] == pytest.approx(34.0)

        event_types = {e["event_type"] for e in fake_db[COL_MAVLINK_EVENTS].docs}
        assert {"arm_state_changed", "flight_mode_changed", "statustext", "takeoff"} <= event_types
        takeoff_ev = next(
            e for e in fake_db[COL_MAVLINK_EVENTS].docs if e["event_type"] == "takeoff"
        )
        assert takeoff_ev["gps_fix"] is True
        assert takeoff_ev["location"] == {
            "type": "Point",
            "coordinates": [107.7653858, -6.8924947],
        }

        batt_events = fake_db[COL_BATTERY_SEED].docs
        assert len(batt_events) == 1
        assert batt_events[0]["event_type"] == "low_battery_warning"
        assert batt_events[0]["gps_fix"] is True

        # Pastikan /flights & /logs/telemetry bisa membaca hasil ingest
        flights_resp = client.get("/flights")
        assert flights_resp.status_code == 200
        assert flights_resp.json()[0]["id"] == "testflight_date_13-12-26_11-49"
        tel_resp = client.get("/logs/telemetry?session_id=testflight_date_13-12-26_11-49")
        assert tel_resp.status_code == 200
        assert len(tel_resp.json()) == 2


def test_non_finite_values_do_not_poison_session(client):
    body = (
        '{"session_id":"inf_s","elapsed_s":Infinity,"groundspeed_ms":Infinity,'
        '"battery_percentage":NaN}'
    )
    assert (
        client.post(
            "/api/telemetry", content=body, headers={"content-type": "application/json"}
        ).status_code
        == 200
    )
    assert (
        client.post(
            "/api/telemetry",
            json={
                "session_id": "inf_s",
                "elapsed_s": 0.0,
                "groundspeed_ms": 2.0,
                "battery_percentage": 100.0,
            },
        ).status_code
        == 200
    )
    r = client.post(
        "/api/telemetry",
        json={
            "session_id": "inf_s",
            "elapsed_s": 60.0,
            "groundspeed_ms": 4.0,
            "battery_percentage": 90.0,
        },
    )
    assert r.status_code == 200
    d = r.json()["latest_derived"]
    assert d["average_speed_ms"] == pytest.approx(3.0)
    assert d["peak_speed_ms"] == pytest.approx(4.0)
    assert d["battery_estimated_minutes_left"] == pytest.approx(9.0)


def test_multi_session_batch_upserts_all_sessions(make_settings):
    fake_db, tc = _mongo_app(make_settings)
    with tc as client:
        r = client.post(
            "/api/telemetry",
            json={
                "samples": [
                    _sample(session_id="session_A", groundspeed_ms=1.0),
                    _sample(session_id="session_B", groundspeed_ms=3.0),
                ]
            },
        )
    assert r.status_code == 200
    ids = {doc["id"] for doc in fake_db[COL_FLIGHT_SESSIONS].docs}
    assert ids == {"session_A", "session_B"}


def test_switching_session_clears_stale_status_fields(client):
    client.post(
        "/api/telemetry",
        json=_sample(
            session_id="old_s",
            battery_voltage_v=22.0,
            battery_current_a=5.0,
            groundspeed_ms=4.0,
            servo_outputs=[1500, 1500, 1500, 1500],
        ),
    )
    client.post(
        "/api/telemetry",
        json=_sample(
            session_id="new_s",
            battery_voltage_v=0.0,
            battery_current_a=-1.0,
            groundspeed_ms=1.0,
            servo_outputs=None,
        ),
    )
    status = client.get("/status").json()
    assert status["voltage"] is None
    assert status["current"] is None
    assert status["motors"] is None
    assert status["avg_speed"] == pytest.approx(1.0)


def test_mavlink_sentinels_and_out_of_range_coords_sanitized(client):
    client.post(
        "/api/telemetry",
        json=_sample(
            session_id="sent_s",
            latitude=214.748,
            longitude=107.765,
            battery_percentage=105.0,
            battery_voltage_v=65.535,
            battery_mah_consumed=-1.0,
            heading_deg=655.35,
            gps_hdop_m=655.35,
            gps_vdop_m=655.35,
            radio_remrssi=255,
        ),
    )
    t = client.get("/status").json()["telemetry"]
    assert t["latitude"] is None
    assert t["longitude"] is None
    assert t["battery_percentage"] is None
    assert t["battery_voltage_v"] is None
    assert t["battery_mah_consumed"] is None
    assert t["heading_deg"] is None
    assert t["gps_hdop_m"] is None
    assert t["gps_vdop_m"] is None
    assert t["radio_remrssi"] is None
