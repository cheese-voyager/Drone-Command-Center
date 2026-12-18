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
            self.connected = False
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
        except PyMongoError:
            return False

    def get_session(self, session_id: str) -> dict[str, Any] | None:
        if not self.connected or self.sessions is None:
            return None
        try:
            return self.sessions.find_one({"session_id": session_id}, {"_id": 0})
        except PyMongoError:
            return None

    def list_sessions(self, limit: int = 50) -> list[dict[str, Any]]:
        if not self.connected or self.sessions is None:
            return []
        try:
            return list(
                self.sessions.find({}, {"_id": 0}).sort("updated_at", -1).limit(limit)
            )
        except PyMongoError:
            return []

    def record_event(
        self,
        session_id: str,
        event_type: str,
        payload: dict[str, Any],
        *,
        timestamp: str | None = None,
    ) -> bool:
        if not self.connected or self.events is None:
            return False
        try:
            now_utc = datetime.now(timezone.utc)
            doc = {
                "session_id": session_id,
                "event_type": event_type,
                "timestamp": timestamp or now_utc.isoformat(),
                "timestamp_unix": now_utc.timestamp(),
                **payload,
            }
            self.events.insert_one(doc)
            return True
        except PyMongoError:
            return False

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
        if not self.connected or self.telemetry is None:
            return False
        try:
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
            self.telemetry.insert_one(doc)
            return True
        except PyMongoError:
            return False

    def list_events(self, event_type: str = "drop_attempt", limit: int = 200) -> list[dict]:
        if not self.connected or self.events is None:
            return []
        try:
            return list(
                self.events.find({"event_type": event_type}, {"_id": 0})
                .sort("timestamp", -1)
                .limit(limit)
            )
        except PyMongoError:
            return []
