"""Pengaturan aplikasi. Dibaca dari environment variable atau file `.env`."""
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import AliasChoices, Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core import constants

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Drone Penebar Benih"
    app_version: str = "1.0.0"

    # Server (dipakai kalau dijalankan lewat `python -m app.main`)
    host: str = "0.0.0.0"
    port: int = 8000

    # Alamat MAVLink dari MAVProxy
    mavlink_conn: str = "udpin:127.0.0.1:14551"
    # Isi false untuk menjalankan API tanpa Pixhawk (misalnya saat mengembangkan dashboard)
    mavlink_enabled: bool = True
    mavlink_stream_rate_hz: int = Field(constants.MAVLINK_STREAM_RATE_HZ, ge=1)
    mavlink_recv_timeout_s: float = Field(constants.MAVLINK_RECV_TIMEOUT_S, gt=0)
    mavlink_reconnect_delay_s: float = Field(constants.MAVLINK_RECONNECT_DELAY_S, gt=0)

    # Penyimpanan
    data_dir: Path = BACKEND_DIR / "data"
    log_dir: Path = BACKEND_DIR / "logs"
    log_level: str = "INFO"

    # MongoDB (default mati agar dev lokal & CI tanpa server MongoDB tetap berjalan normal)
    mongo_enabled: bool = False
    mongo_uri: SecretStr | None = None
    mongo_db_name: str = Field(
        "drone_command_center",
        validation_alias=AliasChoices("MONGO_DB_NAME", "MONGO_DB"),
    )
    mongo_telemetry_interval_s: float = Field(1.0, ge=0)
    mongo_flush_interval_s: float = Field(2.0, gt=0)
    mongo_telemetry_ttl_days: int = Field(30, ge=1)
    mongo_system_log_ttl_days: int = Field(14, ge=1)

    # Ambang batas event baterai rendah (%)
    low_battery_warning_percent: float = Field(
        constants.LOW_BATTERY_WARNING_PERCENT, gt=0, le=100
    )
    low_battery_critical_percent: float = Field(
        constants.LOW_BATTERY_CRITICAL_PERCENT, gt=0, le=100
    )

    # Ambang batas kalkulasi telemetri Pixhawk
    telemetry_moving_speed_threshold_ms: float = Field(0.3, ge=0.0)
    radio_rssi_strong_dbm: float = -70.0
    radio_rssi_medium_dbm: float = -85.0
    radio_rssi_weak_dbm: float = -100.0

    # WebSocket /ws (detik antar kiriman; 0.2 = 5x per detik)
    ws_interval_s: float = Field(0.2, gt=0)

    # CORS: daftar origin dipisah koma, atau "*" untuk semua
    cors_origins: str = "*"

    # Alat penebar benih: "servo" = servo/thruster di Pixhawk (bawaan),
    # "stepper" = motor stepper di ESP32 yang dikendalikan lewat HTTP
    dropper_mode: Literal["servo", "stepper"] = "servo"
    # Alamat ESP32 (mode stepper). Bawaan firmware = IP Access Point-nya sendiri
    stepper_url: str = "http://192.168.4.1"
    stepper_timeout_s: float = Field(2.0, gt=0)
    stepper_poll_interval_s: float = Field(constants.STEPPER_POLL_INTERVAL_S, gt=0)

    # Kamera
    camera_index: int = 0
    camera_width: int = Field(640, gt=0)
    camera_height: int = Field(480, gt=0)
    camera_fps: float = Field(10.0, gt=0)

    # MQTT (broker bisa Mosquitto di host ini sendiri atau broker lain di jaringan)
    mqtt_enabled: bool = True
    mqtt_host: str = "localhost"
    mqtt_port: int = Field(1883, ge=1, le=65535)
    # Port WebSocket di broker. Dipakai browser (mqtt.js); backend hanya memberitahukannya
    # lewat GET /mqtt supaya dashboard tidak perlu menebak.
    mqtt_ws_port: int = Field(9001, ge=1, le=65535)
    mqtt_username: str | None = None
    mqtt_password: SecretStr | None = None
    mqtt_tls: bool = False
    mqtt_ca_cert: Path | None = None  # kosong = pakai sertifikat CA bawaan sistem
    mqtt_client_id: str | None = None  # kosong = "<device_id>-backend"
    mqtt_keepalive_s: int = Field(30, ge=5)
    # Topik dasar = <prefix>/<device_id>, contoh: seeder/drone1
    mqtt_topic_prefix: str = "seeder"
    mqtt_device_id: str = "drone1"
    # Jeda kirim status ke topik <base>/status (detik)
    mqtt_publish_interval_s: float = Field(0.5, gt=0)
    # false = hanya kirim data, perintah (drop, tes thruster, dll) dari MQTT diabaikan
    mqtt_commands_enabled: bool = True

    @field_validator("stepper_url")
    @classmethod
    def _valid_stepper_url(cls, value: str) -> str:
        value = value.strip().rstrip("/")
        if not value.startswith(("http://", "https://")):
            raise ValueError("harus diawali http:// atau https://, contoh http://192.168.4.1")
        return value

    @field_validator("mqtt_topic_prefix", "mqtt_device_id")
    @classmethod
    def _valid_topic_part(cls, value: str) -> str:
        """Satu potong topik: tanpa spasi dan tanpa karakter khusus MQTT (/ # +)."""
        if not value or any(ch in value for ch in "/#+$") or any(ch.isspace() for ch in value):
            raise ValueError("harus diisi, tanpa spasi dan tanpa karakter / # + $")
        return value

    @property
    def config_path(self) -> Path:
        return self.data_dir / "config.json"

    @property
    def drops_path(self) -> Path:
        return self.data_dir / "drops.json"

    @property
    def events_path(self) -> Path:
        return self.data_dir / "events.json"

    @property
    def mongo_db(self) -> str:
        return self.mongo_db_name

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def mqtt_base_topic(self) -> str:
        return f"{self.mqtt_topic_prefix}/{self.mqtt_device_id}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
