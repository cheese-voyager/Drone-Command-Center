"""Optional MongoDB persistence service aligned with docs/architecture.md."""
from datetime import datetime, timezone
from typing import Any

from app.core.config import Settings
from app.core.logger import get_logger

try:
    from pymongo import MongoClient
    from pymongo.errors import PyMongoError
except ImportError:
    MongoClient = None
    PyMongoError = Exception

log = get_logger("mongo_store")


class MongoStore:
    """Persist flight sessions, telemetry samples, and flight events in MongoDB."""

    def __init__(self, settings: Settings):
        self._settings = settings
        self._client: Any = None
        self._db: Any = None
        self.sessions: Any = None
        self.telemetry: Any = None
        self.events: Any = None
        self.connected = False

    def connect(self) -> bool:
        if self.connected:
            return True
        if not self._settings.mongo_enabled:
            return False
        if MongoClient is None:
            log.warning("MONGO_ENABLED=true tetapi pymongo belum terpasang")
            return False
        try:
            self._client = MongoClient(
                self._settings.mongo_uri, serverSelectionTimeoutMS=2000
            )
            self._client.admin.command("ping")
            self._db = self._client[self._settings.mongo_db]
            self.sessions = self._db[self._settings.mongo_sessions_collection]
            self.telemetry = self._db[self._settings.mongo_telemetry_collection]
            self.events = self._db[self._settings.mongo_events_collection]

            self.sessions.create_index("session_id", unique=True)
            self.telemetry.create_index([("session_id", 1), ("timestamp", 1)])
            self.events.create_index([("session_id", 1), ("timestamp", 1)])
            self.connected = True
            log.info("MongoDB terhubung ke %s", self._settings.mongo_db)
            return True
        except Exception as exc:
            log.warning("MongoDB tidak tersedia: %s", exc)
            self.close()
            return False

    def close(self) -> None:
        if self._client is not None:
            try:
                self._client.close()
            except Exception:
                pass
            self._client = None
        self.connected = False

    def upsert_session(self, session_id: str, summary: dict[str, Any]) -> bool:
        if not self.connected or self.sessions is None:
            return False
        try:
            now_iso = datetime.now(timezone.utc).isoformat()
            update_doc = {k: v for k, v in summary.items() if k != "session_id"}
            update_doc["updated_at"] = now_iso
            self.sessions.update_one(
                {"session_id": session_id},
                {
                    "$set": update_doc,
                    "$setOnInsert": {"session_id": session_id, "created_at": now_iso},
                },
                upsert=True,
            )
            return True
        except PyMongoError as exc:
            log.warning("Gagal menyimpan sesi MongoDB (session=%s): %s", session_id, exc)
            return False

    def _insert_many(self, collection: Any, label: str, docs: list[dict[str, Any]]) -> bool:
        if not docs or not self.connected or collection is None:
            return False
        try:
            collection.insert_many(docs)
            return True
        except PyMongoError as exc:
            log.warning("Gagal menyimpan %d %s MongoDB: %s", len(docs), label, exc)
            return False

    def record_events_batch(self, docs: list[dict[str, Any]]) -> bool:
        return self._insert_many(self.events, "event", docs)

    def record_telemetry_batch(self, docs: list[dict[str, Any]]) -> bool:
        return self._insert_many(self.telemetry, "telemetri", docs)

    def record_event(
        self,
        session_id: str,
        event_type: str,
        payload: dict[str, Any],
        *,
        timestamp: str | None = None,
    ) -> bool:
        now_utc = datetime.now(timezone.utc)
        doc = {
            "session_id": session_id,
            "event_type": event_type,
            "timestamp": timestamp or now_utc.isoformat(),
            "timestamp_unix": now_utc.timestamp(),
            **payload,
        }
        return self.record_events_batch([doc])

    def record_telemetry(
        self,
        session_id: str,
        source: str,
        data: dict[str, Any],
        *,
        timestamp: str | None = None,
        elapsed_s: float | None = None,
        derived: dict[str, Any] | None = None,
    ) -> bool:
        now_utc = datetime.now(timezone.utc)
        doc: dict[str, Any] = {
            "session_id": session_id,
            "source": source,
            "timestamp": timestamp or now_utc.isoformat(),
            "timestamp_unix": now_utc.timestamp(),
            "data": data,
        }
        if elapsed_s is not None:
            doc["elapsed_s"] = elapsed_s
        if derived is not None:
            doc["derived"] = derived
        return self.record_telemetry_batch([doc])
