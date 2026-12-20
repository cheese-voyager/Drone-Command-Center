"""Pelacak sesi penerbangan (armed -> disarm) untuk koleksi `flight_sessions`."""
from __future__ import annotations

import math
import time
from collections.abc import Callable
from copy import deepcopy
from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.status import DroneStatus


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Hitung jarak antar dua koordinat GPS dalam kilometer."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lam = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lam / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _valid_coord(lat: float | None, lon: float | None) -> bool:
    return (
        lat is not None
        and lon is not None
        and math.isfinite(lat)
        and math.isfinite(lon)
        and not (lat == 0.0 and lon == 0.0)
    )


class FlightSessionTracker:
    """Mengubah aliran status menjadi sesi penerbangan start/update/complete."""

    def __init__(
        self,
        drone_id: str,
        *,
        idle_timeout_s: float = 60.0,
        min_duration_s: float = 5.0,
        clock: Callable[[], float] = time.monotonic,
    ):
        self._drone_id = drone_id
        self._idle_timeout_s = idle_timeout_s
        self._min_duration_s = min_duration_s
        self._clock = clock

        self._active: dict | None = None
        self._last_armed_mono: float | None = None
        self._last_coord: tuple[float, float] | None = None
        self._speed_sum = 0.0
        self._speed_count = 0

    @property
    def active_session_id(self) -> str | None:
        return self._active["id"] if self._active is not None else None

    def ingest(self, status: DroneStatus) -> tuple[str | None, dict | None]:
        """Proses satu snapshot status. Mengembalikan `(aksi, dokumen_sesi)`."""
        now_mono = self._clock()
        now_utc = status.time.utc if status.time else datetime.now(timezone.utc)
        flying = bool(status.connected and status.armed)

        if not flying:
            if (
                self._active is not None
                and self._last_armed_mono is not None
                and (now_mono - self._last_armed_mono) >= self._idle_timeout_s
            ):
                return self._close_active(status)
            return None, None

        self._last_armed_mono = now_mono
        if self._active is None:
            return "upsert", self._start_session(status, now_utc)
        return "upsert", self._update_session(status, now_utc)

    def record_drop(self, seeds_consumed: int = 1) -> dict | None:
        """Tambah hitungan drop pada sesi aktif bila sedang terbang."""
        if self._active is None:
            return None
        self._active["drop_count"] += 1
        if self._active["seeds_used"] is not None:
            self._active["seeds_used"] += max(0, seeds_consumed)
        return deepcopy(self._active)

    def finalize_active(self) -> dict | None:
        """Tutup paksa sesi aktif saat backend dimatikan."""
        if self._active is None:
            return None
        _, doc = self._close_active(None)
        return doc

    def _start_session(self, status: DroneStatus, now_utc: datetime) -> dict:
        session_id = f"{now_utc:%Y%m%d-%H%M%S}-{uuid4().hex[:6]}"
        seed_rem = status.seed.remaining if status.seed else None
        modes = [status.mode] if status.mode else []
        self._last_coord = (
            (status.lat, status.lon) if _valid_coord(status.lat, status.lon) else None
        )
        self._speed_sum = status.speed if status.speed is not None else 0.0
        self._speed_count = 1 if status.speed is not None else 0

        self._active = {
            "id": session_id,
            "drone_id": self._drone_id,
            "start": now_utc,
            "end": now_utc,
            "duration_s": 0.0,
            "distance_km": 0.0,
            "max_alt_m": status.alt,
            "max_speed_mps": status.speed,
            "avg_speed_mps": status.speed,
            "seeds_start": seed_rem,
            "seeds_end": seed_rem,
            "seeds_used": 0 if seed_rem is not None else None,
            "drop_count": 0,
            "battery_start_percent": status.battery.remaining_percent if status.battery else None,
            "battery_end_percent": status.battery.remaining_percent if status.battery else None,
            "mode_summary": modes,
            "sample_count": 1,
            "status": "active",
        }
        return deepcopy(self._active)

    def _update_session(self, status: DroneStatus, now_utc: datetime) -> dict:
        s = self._active
        assert s is not None
        s["end"] = now_utc
        s["duration_s"] = round(max(0.0, (now_utc - s["start"]).total_seconds()), 2)
        s["sample_count"] += 1

        if _valid_coord(status.lat, status.lon):
            coord = (float(status.lat), float(status.lon))  # type: ignore[arg-type]
            if self._last_coord is not None:
                s["distance_km"] = round(
                    s["distance_km"]
                    + _haversine_km(
                        self._last_coord[0], self._last_coord[1], coord[0], coord[1]
                    ),
                    4,
                )
            self._last_coord = coord

        if status.alt is not None:
            s["max_alt_m"] = (
                status.alt if s["max_alt_m"] is None else max(s["max_alt_m"], status.alt)
            )

        if status.speed is not None:
            cur_max = s["max_speed_mps"]
            s["max_speed_mps"] = status.speed if cur_max is None else max(cur_max, status.speed)
            self._speed_sum += status.speed
            self._speed_count += 1
            s["avg_speed_mps"] = round(self._speed_sum / self._speed_count, 3)

        if status.seed is not None:
            rem = status.seed.remaining
            s["seeds_end"] = rem
            if s["seeds_start"] is not None:
                s["seeds_used"] = max(s["seeds_used"] or 0, max(0, s["seeds_start"] - rem))

        if status.battery is not None:
            s["battery_end_percent"] = status.battery.remaining_percent

        if status.mode and status.mode not in s["mode_summary"]:
            s["mode_summary"].append(status.mode)

        return deepcopy(s)

    def _close_active(self, status: DroneStatus | None) -> tuple[str | None, dict | None]:
        s = self._active
        assert s is not None
        if status is not None and status.battery is not None:
            s["battery_end_percent"] = status.battery.remaining_percent
        if status is not None and status.seed is not None:
            s["seeds_end"] = status.seed.remaining

        duration_s = s["duration_s"]
        s["status"] = "completed"
        finished = deepcopy(s)

        self._active = None
        self._last_armed_mono = None
        self._last_coord = None
        self._speed_sum = 0.0
        self._speed_count = 0

        if duration_s < self._min_duration_s:
            return None, None
        return "complete", finished
