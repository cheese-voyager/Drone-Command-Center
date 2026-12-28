"""Koneksi MongoDB, setup Time Series collection, dan pembuatan index."""
from __future__ import annotations

from collections.abc import Callable
from typing import Any

from pymongo import ASCENDING, DESCENDING, GEOSPHERE, MongoClient
from pymongo.errors import CollectionInvalid, PyMongoError

from app.core.logger import get_logger

log = get_logger("db.client")

COL_TELEMETRY = "telemetry_logs"
COL_FLIGHT_SESSIONS = "flight_sessions"
COL_DROP_LOGS = "drop_logs"
COL_COMMAND_LOGS = "command_logs"
COL_MAVLINK_EVENTS = "mavlink_event_logs"
COL_BATTERY_SEED = "battery_seed_events"
COL_SYSTEM_LOGS = "system_logs"

ALL_COLLECTIONS = (
    COL_TELEMETRY,
    COL_FLIGHT_SESSIONS,
    COL_DROP_LOGS,
    COL_COMMAND_LOGS,
    COL_MAVLINK_EVENTS,
    COL_BATTERY_SEED,
    COL_SYSTEM_LOGS,
)


def _default_client_factory(uri: str) -> MongoClient:
    return MongoClient(
        uri,
        serverSelectionTimeoutMS=3000,
        connectTimeoutMS=3000,
        socketTimeoutMS=5000,
    )


class MongoDatabase:
    """Wrapper sinkron untuk MongoDB Atlas/lokal dengan inisialisasi aman."""

    def __init__(
        self,
        uri: str | None,
        db_name: str,
        *,
        telemetry_ttl_s: int = 30 * 86400,
        system_log_ttl_s: int = 14 * 86400,
        client_factory: Callable[[str], Any] | None = None,
        database: Any | None = None,
    ):
        self._uri = uri
        self._db_name = db_name
        self._telemetry_ttl_s = telemetry_ttl_s
        self._system_log_ttl_s = system_log_ttl_s
        self._client_factory = client_factory or _default_client_factory
        self._client: Any | None = None
        self._db: Any | None = database
        self._indexes_ready = False
        self._last_error: str | None = None

    @property
    def db_name(self) -> str:
        return self._db_name

    @property
    def last_error(self) -> str | None:
        return self._last_error

    @property
    def is_ready(self) -> bool:
        return self._db is not None

    def connect(self) -> bool:
        """Pastikan koneksi & index siap. Tidak melempar error kalau MongoDB offline."""
        if self._db is None:
            if not self._uri:
                self._last_error = "MONGO_URI belum diisi"
                return False
            try:
                self._client = self._client_factory(self._uri)
                self._client.admin.command("ping")
                self._db = self._client[self._db_name]
            except Exception as exc:
                self._last_error = str(exc)
                log.warning("Gagal terhubung ke MongoDB (%s): %s", self._db_name, exc)
                self._close_client_quietly()
                return False

        if not self._indexes_ready:
            try:
                self.ensure_indexes()
                self._indexes_ready = True
            except Exception as exc:
                self._last_error = str(exc)
                log.warning("Gagal membuat index MongoDB: %s", exc)
                return False

        self._last_error = None
        return True

    def ensure_indexes(self) -> None:
        """Buat Time Series collection untuk telemetry dan seluruh index yang dibutuhkan."""
        if self._db is None:
            return
        existing = set(self._db.list_collection_names())
        if COL_TELEMETRY not in existing:
            try:
                self._db.create_collection(
                    COL_TELEMETRY,
                    timeseries={
                        "timeField": "ts",
                        "metaField": "meta",
                        "granularity": "seconds",
                    },
                    expireAfterSeconds=self._telemetry_ttl_s,
                )
            except CollectionInvalid:
                pass
            except TypeError:
                # Fallback jika DB tiruan di test tidak menerima kwarg timeseries
                self._db.create_collection(COL_TELEMETRY)

        self._db[COL_TELEMETRY].create_index([("meta.session_id", ASCENDING), ("ts", ASCENDING)])

        self._db[COL_FLIGHT_SESSIONS].create_index([("id", ASCENDING)], unique=True)
        self._db[COL_FLIGHT_SESSIONS].create_index([("drone_id", ASCENDING), ("start", DESCENDING)])

        self._db[COL_DROP_LOGS].create_index([("drone_id", ASCENDING), ("ts", DESCENDING)])
        self._db[COL_DROP_LOGS].create_index(
            [("flight_session_id", ASCENDING), ("ts", ASCENDING)]
        )
        self._db[COL_DROP_LOGS].create_index([("location", GEOSPHERE)], sparse=True)

        self._db[COL_COMMAND_LOGS].create_index([("drone_id", ASCENDING), ("ts", DESCENDING)])
        self._db[COL_COMMAND_LOGS].create_index(
            [("cmd", ASCENDING), ("ok", ASCENDING), ("ts", DESCENDING)]
        )

        self._db[COL_MAVLINK_EVENTS].create_index([("drone_id", ASCENDING), ("ts", DESCENDING)])
        self._db[COL_MAVLINK_EVENTS].create_index(
            [("flight_session_id", ASCENDING), ("ts", ASCENDING)]
        )
        self._db[COL_MAVLINK_EVENTS].create_index([("is_failsafe", ASCENDING), ("ts", DESCENDING)])
        self._db[COL_MAVLINK_EVENTS].create_index([("location", GEOSPHERE)], sparse=True)

        self._db[COL_BATTERY_SEED].create_index(
            [("drone_id", ASCENDING), ("event_type", ASCENDING), ("ts", DESCENDING)]
        )
        self._db[COL_BATTERY_SEED].create_index([("location", GEOSPHERE)], sparse=True)

        self._db[COL_SYSTEM_LOGS].create_index(
            [("ts", ASCENDING)], expireAfterSeconds=self._system_log_ttl_s
        )

    def collection(self, name: str) -> Any | None:
        if self._db is None and not self.connect():
            return None
        return self._db[name]

    def ping(self) -> bool:
        if self._db is None:
            return self.connect()
        try:
            if self._client is not None:
                self._client.admin.command("ping")
            else:
                self._db.list_collection_names()
            self._last_error = None
            return True
        except PyMongoError as exc:
            self._last_error = str(exc)
            return False
        except Exception as exc:
            self._last_error = str(exc)
            return False

    def _close_client_quietly(self) -> None:
        if self._client is not None:
            try:
                self._client.close()
            except Exception:
                pass
            self._client = None

    def close(self) -> None:
        self._close_client_quietly()
        self._db = None
        self._indexes_ready = False
