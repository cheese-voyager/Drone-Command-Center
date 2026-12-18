from fastapi.testclient import TestClient

from app.main import create_app
from app.services.mongo_store import MongoStore


class _FakeCursor:
    def __init__(self, docs: list[dict]):
        self._docs = list(docs)

    def sort(self, key: str, direction: int):
        reverse = direction < 0
        self._docs.sort(key=lambda d: d.get(key, ""), reverse=reverse)
        return self

    def limit(self, count: int):
        self._docs = self._docs[:count]
        return self

    def __iter__(self):
        return iter(self._docs)


class _FakeCollection:
    def __init__(self):
        self.docs: list[dict] = []
        self.indexes: list[object] = []

    def create_index(self, keys, **kwargs):
        self.indexes.append((keys, kwargs))

    def insert_one(self, doc: dict):
        self.docs.append(dict(doc))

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

    def find_one(self, filt: dict, projection: dict | None = None):
        match = next(
            (d for d in self.docs if all(d.get(k) == v for k, v in filt.items())),
            None,
        )
        if match is None:
            return None
        if projection and projection.get("_id") == 0:
            return {k: v for k, v in match.items() if k != "_id"}
        return dict(match)

    def find(self, filt: dict, projection: dict | None = None):
        rows = [d for d in self.docs if all(d.get(k) == v for k, v in filt.items())]
        if projection and projection.get("_id") == 0:
            rows = [{k: v for k, v in d.items() if k != "_id"} for d in rows]
        return _FakeCursor(rows)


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


def test_mongo_store_upsert_session_and_query(make_settings):
    store = _connected_store(make_settings)

    assert store.upsert_session("flight_01", {"sample_count": 1, "peak_speed_ms": 1.2}) is True
    assert store.upsert_session("flight_01", {"sample_count": 2, "peak_speed_ms": 3.4}) is True

    session = store.get_session("flight_01")
    assert session is not None
    assert session["session_id"] == "flight_01"
    assert session["sample_count"] == 2
    assert session["peak_speed_ms"] == 3.4
    assert "created_at" in session
    assert "updated_at" in session
    assert len(store.list_sessions()) == 1


def test_container_wires_and_closes_mongo(make_settings):
    store = _connected_store(make_settings)
    app = create_app(make_settings(), mongo=store)
    with TestClient(app) as client:
        assert client.app.state.container.mongo is store
    assert store.connected is False
