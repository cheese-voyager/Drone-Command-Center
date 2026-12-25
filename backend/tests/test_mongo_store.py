from fastapi.testclient import TestClient

from app.main import create_app
from app.services.mongo_store import MongoStore, PyMongoError


class _FakeCollection:
    def __init__(self):
        self.docs: list[dict] = []
        self.indexes: list[object] = []
        self.insert_many_calls = 0

    def create_index(self, keys, **kwargs):
        self.indexes.append((keys, kwargs))

    def insert_many(self, docs: list[dict]):
        self.insert_many_calls += 1
        self.docs.extend(dict(doc) for doc in docs)

    def update_one(self, filt: dict, update: dict, upsert: bool = False):
        match = next(
            (d for d in self.docs if all(d.get(k) == v for k, v in filt.items())),
            None,
        )
        if match is None:
            if not upsert:
                return
            match = dict(filt)
            if "$setOnInsert" in update:
                match.update(update["$setOnInsert"])
            self.docs.append(match)
        if "$set" in update:
            match.update(update["$set"])


def _connected_store(make_settings) -> MongoStore:
    store = MongoStore(make_settings(mongo_enabled=True))
    store.sessions = _FakeCollection()
    store.telemetry = _FakeCollection()
    store.events = _FakeCollection()
    store.connected = True
    return store


def test_mongo_store_disabled_by_default(settings):
    store = MongoStore(settings)
    assert store.connect() is False
    assert store.connected is False
    assert store.record_telemetry("s1", "logger", {"speed": 1.0}) is False
    assert store.record_telemetry_batch([]) is False
    assert store.upsert_session("s1", {"samples": 1}) is False


def test_mongo_store_preserves_sample_timestamp_and_derived(make_settings):
    store = _connected_store(make_settings)

    ok = store.record_telemetry(
        "flight_01",
        "pixhawk_logger",
        {"groundspeed_ms": 2.5},
        timestamp="2026-12-13T11:49:46.200",
        elapsed_s=6.0,
        derived={"average_speed_ms": 2.5},
    )
    assert ok is True
    doc = store.telemetry.docs[0]
    assert doc["session_id"] == "flight_01"
    assert doc["timestamp"] == "2026-12-13T11:49:46.200"
    assert doc["elapsed_s"] == 6.0
    assert doc["data"] == {"groundspeed_ms": 2.5}
    assert doc["derived"] == {"average_speed_ms": 2.5}


def test_mongo_store_upsert_session_updates_in_place(make_settings):
    store = _connected_store(make_settings)

    assert store.upsert_session("flight_01", {"sample_count": 1, "peak_speed_ms": 1.2}) is True
    assert store.upsert_session("flight_01", {"sample_count": 2, "peak_speed_ms": 3.4}) is True

    assert len(store.sessions.docs) == 1
    session = store.sessions.docs[0]
    assert session["session_id"] == "flight_01"
    assert session["sample_count"] == 2
    assert session["peak_speed_ms"] == 3.4
    assert "created_at" in session
    assert "updated_at" in session


def test_container_wires_and_closes_mongo(make_settings, monkeypatch):
    def _boom(*args, **kwargs):
        raise OSError("should not dial MongoDB for injected store")

    monkeypatch.setattr("app.services.mongo_store.MongoClient", _boom)
    store = _connected_store(make_settings)
    app = create_app(make_settings(), mongo=store)
    with TestClient(app) as client:
        assert client.app.state.container.mongo is store
        assert store.connected is True
    assert store.connected is False


def test_mongo_store_logs_warning_on_write_failure(make_settings, caplog):
    class _FailingCollection(_FakeCollection):
        def update_one(self, filt, update, upsert=False):
            raise PyMongoError("disk full")

        def insert_many(self, docs):
            raise PyMongoError("disk full")

    store = _connected_store(make_settings)
    store.sessions = _FailingCollection()
    store.telemetry = _FailingCollection()
    store.events = _FailingCollection()

    with caplog.at_level("WARNING", logger="seeder.mongo_store"):
        assert store.upsert_session("s1", {"sample_count": 1}) is False
        assert store.record_telemetry("s1", "logger", {"groundspeed_ms": 1.0}) is False
        assert store.record_event("s1", "statustext", {"text": "hi"}) is False

    assert len([r for r in caplog.records if r.levelname == "WARNING"]) == 3
