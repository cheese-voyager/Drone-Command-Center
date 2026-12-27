"""Lapisan logika. `build_container` merakit semua service jadi satu paket."""
from dataclasses import dataclass

from app.core.config import Settings
from app.services.battery_service import BatteryService
from app.services.camera_service import CameraService
from app.services.config_store import ConfigStore
from app.services.drone_service import DroneService
from app.services.drop_history import DropHistory
from app.services.drop_service import DropService
from app.services.mavlink_client import MavlinkFactory, create_link
from app.services.mongo_store import MongoStore
from app.services.mqtt_service import MqttClientFactory, MqttService
from app.services.seed_service import SeedService
from app.services.stepper_client import StepperClient
from app.services.stepper_service import StepperService
from app.services.telemetry_processor import TelemetryProcessor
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
    mongo: MongoStore
    telemetry: TelemetryProcessor
    stepper: StepperService | None = None  # hanya ada kalau DROPPER_MODE=stepper

    def shutdown(self) -> None:
        """Dipanggil saat aplikasi mati: pastikan thruster berhenti, lalu tutup koneksi."""
        self.thruster.stop()
        self.mqtt.stop()
        self.drone.stop()
        self.camera.close()
        self.mongo.close()


def build_container(
    settings: Settings,
    link_factory: MavlinkFactory | None = None,
    camera: CameraService | None = None,
    mqtt_factory: MqttClientFactory | None = None,
    mongo: MongoStore | None = None,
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
    stepper = None
    if settings.dropper_mode == "stepper":
        stepper = StepperService(
            StepperClient(settings.stepper_url, settings.stepper_timeout_s),
            settings.stepper_poll_interval_s,
        )
    thruster = ThrusterService(config, drone, stepper)
    drops = DropService(config, seeds, thruster, drone, history)
    camera = camera or CameraService(
        settings.camera_width,
        settings.camera_height,
        settings.camera_fps,
        settings.camera_index,
    )
    mqtt = MqttService(settings, drone, battery, seeds, drops, thruster, mqtt_factory)
    drops.add_listener(mqtt.publish_drop)  # setiap drop (REST atau MQTT) jadi event MQTT
    mongo_store = mongo or MongoStore(settings)
    if mongo is None:
        mongo_store.connect()
    telemetry = TelemetryProcessor(settings)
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
        mongo=mongo_store,
        telemetry=telemetry,
        stepper=stepper,
    )


__all__ = ["ServiceContainer", "build_container"]
