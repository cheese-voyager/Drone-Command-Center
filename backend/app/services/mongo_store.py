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

    def record_event(self, session_id: str, event_type: str, payload: dict[str, Any]) -> bool:
        if not self.connected or self.events is None:
            return False
        try:
            now_utc = datetime.now(timezone.utc)
            doc = {
                "session_id": session_id,
                "event_type": event_type,
                "timestamp": now_utc.isoformat(),
                "timestamp_unix": now_utc.timestamp(),
                **payload,
            }
            self.events.insert_one(doc)
            return True
        except PyMongoError:
            return False

    def record_telemetry(self, session_id: str, source: str, data: dict[str, Any]) -> bool:
        if not self.connected or self.telemetry is None:
            return False
        try:
            now_utc = datetime.now(timezone.utc)
            doc = {
                "session_id": session_id,
                "source": source,
                "timestamp": now_utc.isoformat(),
                "timestamp_unix": now_utc.timestamp(),
                "data": data,
            }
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
