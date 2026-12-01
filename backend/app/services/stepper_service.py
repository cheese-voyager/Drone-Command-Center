"""Dropper stepper di ESP32: jalankan drop/putaran tes, tunggu selesai, stop darurat.

Catatan perilaku firmware yang dijaga di sini:
- `DROP` saat motor masih berputar membatalkan putaran pertama tapi tetap mengurangi
  stok ESP32, jadi sebelum mengirim kita cek status dan menolak kalau masih `RUNNING`.
- `DROP` diam-diam tidak melakukan apa-apa kalau stok di ESP32 = 0 (balasannya tetap `ok`).
  Karena itu stok ESP32 disamakan dengan sisa benih backend (`payload=`) pada setiap drop.
- `thrust_percent` dipetakan ke kecepatan motor (1-15 RPM). Satu drop = `steps_per_drop`
  langkah (bawaan 2048 = satu putaran), jadi lamanya ditentukan kecepatan, bukan `duration_s`.
"""
import threading
import time
from collections.abc import Callable

from app.core.constants import (
    STEPPER_MAX_RPM,
    STEPPER_MIN_RPM,
    STEPPER_STEPS_PER_REV,
    STEPPER_STOP_RETRIES,
    STEPPER_WATCH_MARGIN_S,
)
from app.core.exceptions import (
    BusyError,
    DropperCommandError,
    DropperUnavailableError,
    NotEnoughSeedsError,
)
from app.core.logger import get_logger
from app.services.stepper_client import StepperClient

log = get_logger("stepper")

RUNNING = "RUNNING"  # nilai `status` di firmware saat motor berputar


def rpm_for_thrust(thrust: float) -> int:
    """Thrust 0-100% menjadi kecepatan STEPPER_MIN_RPM-STEPPER_MAX_RPM."""
    rpm = round(STEPPER_MIN_RPM + (STEPPER_MAX_RPM - STEPPER_MIN_RPM) * thrust / 100)
    return max(STEPPER_MIN_RPM, min(STEPPER_MAX_RPM, rpm))


def seconds_for(steps: int, rpm: int) -> float:
    return steps * 60 / (rpm * STEPPER_STEPS_PER_REV)


class StepperService:
    def __init__(self, client: StepperClient, poll_interval_s: float = 0.3):
        self._client = client
        self._poll_interval_s = poll_interval_s
        self._cancel = threading.Event()  # diset oleh stop darurat

    # ---------- Drop ----------
    def start_drop(
        self, thrust: float, seeds_remaining: int, on_done: Callable[[], None]
    ) -> float:
        """Satu drop = satu putaran penuh. Return lama putaran (detik, estimasi).

        `on_done` dipanggil sekali saat motor selesai/berhenti (di thread lain)."""
        if seeds_remaining < 1:
            raise NotEnoughSeedsError()
        rpm = rpm_for_thrust(thrust)
        self._cancel.clear()  # sebelum cek status, supaya stop darurat sesudahnya tidak hilang
        before = self._preflight()
        steps = _as_positive_int(before.get("steps_per_drop"), STEPPER_STEPS_PER_REV)
        expected = seconds_for(steps, rpm)
        # payload= menyamakan stok ESP32 dengan sisa benih backend sebelum DROP dijalankan
        self._send("DROP", speed=rpm, payload=seeds_remaining)
        self._watch_in_background(expected, on_done)
        return expected

    # ---------- Tes putar (tidak mengurangi stok ESP32) ----------
    def start_rotation(
        self, thrust: float, duration: float, on_done: Callable[[], None]
    ) -> int:
        """Putar searah jarum jam selama kira-kira `duration` detik. Return jumlah langkah."""
        rpm = rpm_for_thrust(thrust)
        self._cancel.clear()
        self._preflight()
        steps = max(1, round(duration * rpm * STEPPER_STEPS_PER_REV / 60))
        self._send("CW", speed=rpm, steps=steps)
        self._watch_in_background(seconds_for(steps, rpm), on_done)
        return steps

    # ---------- Stop darurat ----------
    def stop(self) -> bool:
        """Hentikan motor. Return False kalau perintah STOP tidak sampai ke ESP32."""
        self._cancel.set()
        return self._send_stop()

    # ---------- Internal ----------
    def _preflight(self) -> dict:
        status = self._client.status()  # error di sini = ESP32 tidak terjangkau
        if status.get("status") == RUNNING:
            raise BusyError("Dropper ESP32 masih berputar")
        return status

    def _send(self, cmd: str, **params: int) -> None:
        self._client.command(cmd, **params)
        if self._cancel.is_set():
            # Stop darurat masuk di sela pengecekan dan pengiriman: jangan biarkan motor jalan
            self._send_stop()
            raise DropperCommandError("Dibatalkan oleh stop darurat")

    def _send_stop(self) -> bool:
        for attempt in range(1, STEPPER_STOP_RETRIES + 1):
            try:
                self._client.command("STOP")
                return True
            except (DropperUnavailableError, DropperCommandError):
                log.error(
                    "Gagal mengirim STOP ke ESP32 (percobaan %d/%d)",
                    attempt,
                    STEPPER_STOP_RETRIES,
                )
        log.critical("STOP DARURAT GAGAL: ESP32 di %s tidak menjawab", self._client.base_url)
        return False

    def _watch_in_background(self, expected_s: float, on_done: Callable[[], None]) -> None:
        threading.Thread(
            target=self._watch,
            args=(expected_s, on_done),
            name="stepper-watch",
            daemon=True,
        ).start()

    def _watch(self, expected_s: float, on_done: Callable[[], None]) -> None:
        """Tunggu sampai ESP32 tidak lagi RUNNING (atau stop darurat / waktu habis)."""
        deadline = time.monotonic() + expected_s * 1.5 + STEPPER_WATCH_MARGIN_S
        try:
            while not self._cancel.wait(self._poll_interval_s):
                if time.monotonic() > deadline:
                    log.warning("ESP32 masih RUNNING melewati batas waktu, status dilepas")
                    break
                try:
                    if self._client.status().get("status") != RUNNING:
                        break
                except (DropperUnavailableError, DropperCommandError):
                    continue  # gagal sesaat (WiFi), coba lagi sampai batas waktu
        finally:
            on_done()


def _as_positive_int(value: object, default: int) -> int:
    try:
        number = int(value)  # type: ignore[call-overload]
    except (TypeError, ValueError):
        return default
    return number if number > 0 else default
