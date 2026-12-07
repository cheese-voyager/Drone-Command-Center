"""Lapisan logika. `build_container` merakit semua service jadi satu paket."""
from dataclasses import dataclass

from app.core.config import Settings
from app.db import LogRepository, LogService, MongoDatabase
from app.services.battery_service import BatteryService
from app.services.camera_service import CameraService
from app.services.config_store import ConfigStore
from app.services.drone_service import DroneService
from app.services.drop_history import DropHistory
from app.services.drop_service import DropService
from app.services.mavlink_client import MavlinkFactory, create_link
from app.services.mqtt_service import MqttClientFactory, MqttService
from app.services.seed_service import SeedService
from app.services.thruster_service import ThrusterService


@dataclass
class ServiceContainer:
    settings: Settings
    config: ConfigStore
    battery: BatteryService
    seeds: SeedService
    history: DropHistory
    drone: DroneService
    thruster: ThrusterService
    drops: DropService
    camera: CameraService
    mqtt: MqttService
    mongo_db: MongoDatabase
    logs: LogService
    log_repo: LogRepository

    def shutdown(self) -> None:
        """Dipanggil saat aplikasi mati: pastikan thruster berhenti, lalu tutup koneksi."""
        self.thruster.stop()
        self.mqtt.stop()
        self.logs.stop()
        self.drone.stop()
        self.camera.close()


def _attach_db_listeners(drops: DropService, mqtt: MqttService, logs: LogService) -> None:
    drops.add_listener(logs.on_drop)

    event_map = {
        "battery": "battery_reset",
        "seed-load": "seed_load",
        "drop-config": "drop_config",
    }

    def on_mqtt_command(event: dict) -> None:
        logs.record_command(**event)
        if event.get("ok") and event.get("cmd") in event_map:
            logs.record_battery_seed_event(
                event_type=event_map[event["cmd"]],
                channel="mqtt",
                details=event.get("payload") or {},
            )

    mqtt.add_command_listener(on_mqtt_command)


def build_container(
    settings: Settings,
    link_factory: MavlinkFactory | None = None,
    camera: CameraService | None = None,
    mqtt_factory: MqttClientFactory | None = None,
    mongo_db: MongoDatabase | None = None,
) -> ServiceContainer:
    config = ConfigStore(settings.config_path)
    battery = BatteryService(config)
    seeds = SeedService(config)
    history = DropHistory(settings.drops_path)
    drone = DroneService(
        settings.mavlink_conn,
        link_factory or create_link,
        battery,
        seeds,
        stream_rate_hz=settings.mavlink_stream_rate_hz,
        recv_timeout_s=settings.mavlink_recv_timeout_s,
        reconnect_delay_s=settings.mavlink_reconnect_delay_s,
    )
    thruster = ThrusterService(config, drone)
    drops = DropService(config, seeds, thruster, drone, history)
    camera = camera or CameraService(
        settings.camera_width,
        settings.camera_height,
        settings.camera_fps,
        settings.camera_index,
    )
    mqtt = MqttService(settings, drone, battery, seeds, drops, thruster, mqtt_factory)

    uri = settings.mongo_uri.get_secret_value() if settings.mongo_uri else None
    db = mongo_db or MongoDatabase(
        uri,
        settings.mongo_db_name,
        telemetry_ttl_s=settings.mongo_telemetry_ttl_days * 86400,
        system_log_ttl_s=settings.mongo_system_log_ttl_days * 86400,
    )
    logs = LogService(
        db,
        drone,
        drone_id=settings.mqtt_device_id,
        enabled=settings.mongo_enabled,
        sample_interval_s=settings.mongo_telemetry_interval_s,
        flush_interval_s=settings.mongo_flush_interval_s,
        seeds_per_drop=config.section("drop").get("seeds_per_drop", 1),
    )
    log_repo = LogRepository(db, enabled=settings.mongo_enabled)

    drops.add_listener(mqtt.publish_drop)  # setiap drop (REST atau MQTT) jadi event MQTT
    _attach_db_listeners(drops, mqtt, logs)

    return ServiceContainer(
        settings=settings,
        config=config,
        battery=battery,
        seeds=seeds,
        history=history,
        drone=drone,
        thruster=thruster,
        drops=drops,
        camera=camera,
        mqtt=mqtt,
        mongo_db=db,
        logs=logs,
        log_repo=log_repo,
    )


__all__ = ["ServiceContainer", "build_container"]
