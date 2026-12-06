import json


def _payload(session_id="testflight_04-12-26"):
    return {
        "session_id": session_id,
        "session": {"duration_s": 12.5},
        "flight_telemetry": {"battery": {"voltage_v": None}},
        "mission_and_dropper": {"waypoints_reached": []},
        "messages": [{"message_type": "HEARTBEAT", "count": 10}],
        "merged_telemetry": [{"elapsed_s": "1.0", "GLOBAL_POSITION_INT.lat": "-69175000"}],
        "message_summary": [],
    }


def test_flight_dataset_upload_saved_as_json(client, settings):
    response = client.post("/dataset/flights", json=_payload())

    assert response.status_code == 201
    assert response.json() == {"status": "stored", "session_id": "testflight_04-12-26"}
    stored = settings.data_dir / "flight_datasets" / "testflight_04-12-26.json"
    assert json.loads(stored.read_text(encoding="utf-8")) == _payload()


def test_flight_dataset_can_be_listed_and_retrieved(client):
    client.post("/dataset/flights", json=_payload())

    assert client.get("/dataset/flights").json() == {"sessions": ["testflight_04-12-26"]}
    assert client.get("/dataset/flights/testflight_04-12-26").json() == _payload()


def test_duplicate_session_upload_is_rejected(client):
    assert client.post("/dataset/flights", json=_payload()).status_code == 201

    response = client.post("/dataset/flights", json=_payload())

    assert response.status_code == 409


def test_invalid_session_id_is_rejected(client):
    response = client.post("/dataset/flights", json=_payload("../outside"))

    assert response.status_code == 422


def test_unknown_dataset_fields_are_rejected(client):
    payload = _payload()
    payload["extra"] = "not allowed"

    assert client.post("/dataset/flights", json=payload).status_code == 422


def test_missing_dataset_is_404(client):
    assert client.get("/dataset/flights/not_found").status_code == 404
