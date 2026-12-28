"""Drop benih: atur thrust/durasi, jalankan drop, catat titik drop beserta status GPS."""
import time
from collections.abc import Callable

from app.core.exceptions import NotEnoughSeedsError
from app.core.logger import get_logger
from app.schemas.drop import DropConfig, DropConfigRequest, DropRecord, is_valid_geo
from app.services.config_store import ConfigStore
from app.services.drone_service import DroneService
from app.services.drop_history import DropHistory
from app.services.seed_service import SeedService
from app.services.thruster_service import ThrusterService, validate_duration, validate_thrust

log = get_logger("drop")


class DropService:
    def __init__(
        self,
        config: ConfigStore,
        seeds: SeedService,
        thruster: ThrusterService,
        drone: DroneService,
        history: DropHistory,
    ):
        self._config = config
        self._seeds = seeds
        self._thruster = thruster
        self._drone = drone
        self._history = history
        self._listeners: list[Callable[[DropRecord], None]] = []

    def add_listener(self, listener: Callable[[DropRecord], None]) -> None:
        """Daftarkan fungsi yang dipanggil setiap selesai drop (MQTT, DB, & EventService)."""
        self._listeners.append(listener)

    def history(self) -> list[DropRecord]:
        return self._history.list()

    def get_config(self) -> DropConfig:
        return DropConfig(**self._config.section("drop"))

    def update_config(self, req: DropConfigRequest) -> DropConfig:
        """Atur thrust (0-100) dan durasi (detik) untuk drop berikutnya."""
        values = {}
        if req.thrust_percent is not None:
            validate_thrust(req.thrust_percent)
            values["thrust_percent"] = req.thrust_percent
        if req.duration_s is not None:
            validate_duration(req.duration_s)
            values["duration_s"] = req.duration_s
        return DropConfig(**self._config.update_section("drop", values))

    def drop(self, thrust: float | None = None, duration: float | None = None) -> DropRecord:
        """Jalankan drop dengan pengaturan tersimpan (atau nilai yang diberikan)."""
        d = self._config.section("drop")
        thrust = d["thrust_percent"] if thrust is None else thrust
        duration = d["duration_s"] if duration is None else duration
        validate_thrust(thrust)
        validate_duration(duration)

        self._thruster.reserve("Drop sedang berjalan")
        try:
            if self._seeds.remaining < d["seeds_per_drop"]:
                raise NotEnoughSeedsError()
        except BaseException:
            self._thruster.release()
            raise

        snap = self._drone.get_status()
        has_fix = is_valid_geo(snap.lat, snap.lon) and (
            snap.gps_fix is None or snap.gps_fix >= 2
        )
        lat = snap.lat if has_fix else None
        lon = snap.lon if has_fix else None
        alt = snap.alt
        taken_at = time.time()

        # Kalau perintah ke Pixhawk/ESP32 gagal, error naik ke sini dan benih tidak dikurangi.
        # Return = lama drop sebenarnya (mode stepper: ditentukan kecepatan motor).
        duration = self._thruster.start_drop(thrust, duration, self._seeds.remaining)

        self._seeds.consume(d["seeds_per_drop"])
        record = DropRecord(
            time=taken_at,
            lat=lat,
            lon=lon,
            alt=alt,
            gps_fix=has_fix,
            thrust=thrust,
            duration=duration,
            seeds_remaining=self._seeds.remaining,
        )
        self._history.add(record)
        for listener in self._listeners:
            try:
                listener(record)
            except Exception:  # pendengar yang error tidak boleh menggagalkan drop
                log.exception("Pendengar drop gagal")
        return record
