"""
stepper_client.py - Klien Komunikasi, Kontrol Stepper, dan Perekam Snapshot Kamera ESP32-CAM.

Mendukung komunikasi HTTP REST API, pengambilan frame snapshot JPEG dari kamera OV2640,
serta penyimpanan data otomatis ke database SQLite (merged_telemetry.db) dan berkas CSV lokal.
"""

import csv
import json
import os
import threading
import time
import urllib.parse
import urllib.request
from datetime import datetime

try:
    import serial
except ImportError:
    serial = None


class StepperClient:
    def __init__(self, log_callback=None, status_callback=None, snapshot_dir=None, auto_capture=True):
        self.log_callback = log_callback
        self.status_callback = status_callback
        self.auto_capture = auto_capture

        self.mode = "http"
        self.host = "192.168.4.1"
        self.port = 80
        self.stream_port = 81
        self.serial_port = None
        self.baudrate = 115200
        self.ser = None

        self.is_connected = False
        self.stop_event = threading.Event()
        self.poll_thread = None

        self.snapshot_dir = snapshot_dir or os.path.join(os.path.dirname(os.path.abspath(__file__)), "snapshots")
        os.makedirs(self.snapshot_dir, exist_ok=True)

        self.telemetry = {
            "status": "DISCONNECTED",
            "direction": "NONE",
            "speed_rpm": 10,
            "total_drops": 0,
            "remaining_payload": 10,
            "total_steps": 0,
            "steps_per_drop": 2048,
            "uptime_ms": 0,
            "latest_snapshot": ""
        }

        self.local_csv_path = None
        self.csv_lock = threading.Lock()

    def _log(self, message):
        if self.log_callback:
            try:
                self.log_callback(f"[STEPPER/CAM] {message}")
            except Exception:
                pass
        else:
            print(f"[STEPPER/CAM] {message}")

    def set_snapshot_dir(self, directory):
        self.snapshot_dir = directory
        os.makedirs(self.snapshot_dir, exist_ok=True)

    def set_local_log_path(self, filepath):
        with self.csv_lock:
            self.local_csv_path = filepath
            os.makedirs(os.path.dirname(os.path.abspath(filepath)), exist_ok=True)
            if not os.path.exists(filepath):
                try:
                    os.makedirs(os.path.dirname(os.path.abspath(filepath)), exist_ok=True)
                    with open(filepath, "w", newline="", encoding="utf-8") as f:
                        writer = csv.writer(f)
                        writer.writerow([
                            "iso_timestamp",
                            "epoch_timestamp",
                            "event_type",
                            "direction",
                            "drops_count",
                            "remaining_payload",
                            "speed_rpm",
                            "total_steps",
                            "snapshot_path",
                            "status"
                        ])
                except Exception as e:
                    self._log(f"Gagal menginisialisasi CSV lokal: {e}")

    def capture_snapshot(self, filename_prefix="snap"):
        if not self.is_connected or self.mode != "http":
            return ""

        url = f"http://{self.host}:{self.port}/capture"
        timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{filename_prefix}_{timestamp_str}.jpg"
        filepath = os.path.join(self.snapshot_dir, filename)

        try:
            req = urllib.request.Request(url, headers={"User-Agent": "DroneCommandCenter"})
            with urllib.request.urlopen(req, timeout=3.5) as response:
                if response.status == 200:
                    data = response.read()
                    with open(filepath, "wb") as f:
                        f.write(data)
                    self._log(f"Snapshot tersimpan di: {filepath} ({len(data)} bytes)")
                    self.telemetry["latest_snapshot"] = filepath
                    return filepath
        except Exception as e:
            self._log(f"Gagal mengambil snapshot kamera: {e}")
            return ""

    def record_local_event(self, event_type, direction="NONE", snapshot_path=""):
        now = time.time()
        iso_str = datetime.now().isoformat(timespec="milliseconds")
        drops = self.telemetry.get("total_drops", 0)
        remaining = self.telemetry.get("remaining_payload", 0)
        rpm = self.telemetry.get("speed_rpm", 10)
        steps = self.telemetry.get("total_steps", 0)
        status = self.telemetry.get("status", "UNKNOWN")


        if self.local_csv_path:
            with self.csv_lock:
                try:
                    with open(self.local_csv_path, "a", newline="", encoding="utf-8") as f:
                        writer = csv.writer(f)
                        writer.writerow([
                            iso_str,
                            f"{now:.3f}",
                            event_type,
                            direction,
                            drops,
                            remaining,
                            rpm,
                            steps,
                            snapshot_path,
                            status
                        ])
                except Exception as e:
                    self._log(f"Gagal mencatat event ke CSV: {e}")

    def connect_http(self, host, port=80, stream_port=81):
        self.disconnect()
        self.mode = "http"
        self.host = host.strip()
        self.port = int(port)
        self.stream_port = int(stream_port)

        url = f"http://{self.host}:{self.port}/api/status"
        self._log(f"Menghubungi ESP32-CAM di {url} ...")

        try:
            req = urllib.request.Request(url, headers={"User-Agent": "DroneCommandCenter"})
            with urllib.request.urlopen(req, timeout=3.0) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode("utf-8"))
                    self._update_telemetry(data)
                    self.is_connected = True
                    self._log(f"Berhasil terhubung ke ESP32-CAM ({self.host}).")
                    self._start_polling()
                    return True
        except Exception as e:
            self._log(f"Koneksi HTTP ESP32-CAM gagal: {e}")
            self.is_connected = False
            return False

    def connect_serial(self, port_name, baudrate=115200):
        self.disconnect()
        if not serial:
            self._log("Modul pyserial belum terpasang.")
            return False

        self.mode = "serial"
        self.serial_port = port_name
        self.baudrate = baudrate
        self._log(f"Membuka port serial {port_name} @ {baudrate} baud...")

        try:
            self.ser = serial.Serial(port=port_name, baudrate=baudrate, timeout=1.0)
            time.sleep(1.5)
            self.ser.write(b"STATUS\n")
            self.is_connected = True
            self._log(f"Port serial {port_name} terbuka.")
            self._start_polling()
            return True
        except Exception as e:
            self._log(f"Gagal membuka port serial: {e}")
            self.is_connected = False
            return False

    def disconnect(self):
        self.stop_event.set()
        if self.poll_thread and self.poll_thread.is_alive():
            self.poll_thread.join(timeout=1.0)

        if self.ser:
            try:
                self.ser.close()
            except Exception:
                pass
            self.ser = None

        self.is_connected = False
        self.telemetry["status"] = "DISCONNECTED"
        if self.status_callback:
            self.status_callback(self.telemetry)
        self._log("Koneksi ESP32 diputuskan.")

    def _start_polling(self):
        self.stop_event.clear()
        self.poll_thread = threading.Thread(target=self._poll_loop, daemon=True)
        self.poll_thread.start()

    def _poll_loop(self):
        while not self.stop_event.is_set():
            if self.mode == "http":
                try:
                    url = f"http://{self.host}:{self.port}/api/status"
                    req = urllib.request.Request(url, headers={"User-Agent": "DroneCommandCenter"})
                    with urllib.request.urlopen(req, timeout=2.0) as resp:
                        if resp.status == 200:
                            data = json.loads(resp.read().decode("utf-8"))
                            self._update_telemetry(data)
                except Exception:
                    pass
            elif self.mode == "serial" and self.ser and self.ser.is_open:
                try:
                    while self.ser.in_waiting:
                        line = self.ser.readline().decode("utf-8", errors="ignore").strip()
                        if line.startswith("{") and line.endswith("}"):
                            try:
                                data = json.loads(line)
                                self._update_telemetry(data)
                            except Exception:
                                pass
                except Exception:
                    pass

            time.sleep(1.0)

    def _update_telemetry(self, data):
        self.telemetry.update(data)
        if self.status_callback:
            try:
                self.status_callback(self.telemetry)
            except Exception:
                pass

    def send_command(self, cmd, **kwargs):
        if not self.is_connected:
            self._log("Gagal: Perangkat ESP32 belum terhubung.")
            return False

        direction_label = "CW" if cmd in ("CW", "DROP") else ("CCW" if cmd == "CCW" else "NONE")
        allowed_commands = {"CW", "CCW", "DROP", "STOP", "SET_CONFIG", "RESET_COUNTER"}
        if cmd not in allowed_commands:
            self._log(f"Perintah tidak dikenal: {cmd}")
            return False

        snap_path = ""
        if (self.auto_capture and cmd in ("DROP", "CW", "CCW") and
                self.mode == "http" and self.telemetry.get("camera_active", False)):
            snap_path = self.capture_snapshot(filename_prefix=cmd.lower())

        snap_path = snap_path or ""
        if self.mode == "http":
            try:
                params = {"cmd": cmd}
                params.update(kwargs)
                url = f"http://{self.host}:{self.port}/api/control?{urllib.parse.urlencode(params)}"
                req = urllib.request.Request(url, data=b"")
                with urllib.request.urlopen(req, timeout=3.0) as resp:
                    resp_data = resp.read().decode("utf-8")
                    self._log(f"Perintah [{cmd}] dieksekusi: {resp_data}")
                    self.record_local_event(cmd, direction=direction_label, snapshot_path=snap_path)
                    return True
            except Exception as e:
                self._log(f"Gagal mengirim perintah via HTTP: {e}")
                return False

        elif self.mode == "serial" and self.ser and self.ser.is_open:
            try:
                payload = cmd
                if kwargs:
                    payload += " " + " ".join(f"{v}" for v in kwargs.values())
                payload += "\n"
                self.ser.write(payload.encode("utf-8"))
                self._log(f"Perintah [{cmd}] dikirim via Serial.")
                self.record_local_event(cmd, direction=direction_label, snapshot_path=snap_path)
                return True
            except Exception as e:
                self._log(f"Gagal mengirim perintah via Serial: {e}")
                return False

    def download_flash_log(self, destination_path):
        if not self.is_connected or self.mode != "http":
            return False

        url = f"http://{self.host}:{self.port}/api/download_log"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "DroneCommandCenter"})
            with urllib.request.urlopen(req, timeout=10.0) as resp:
                content = resp.read()
                os.makedirs(os.path.dirname(os.path.abspath(destination_path)), exist_ok=True)
                with open(destination_path, "wb") as f:
                    f.write(content)
                self._log(f"Log flash berhasil diunduh ke: {destination_path} ({len(content)} bytes)")
                return True
        except Exception as e:
            self._log(f"Gagal mengunduh log: {e}")
            return False

    def clear_flash_log(self):
        if not self.is_connected or self.mode != "http":
            return False

        url = f"http://{self.host}:{self.port}/api/clear_log"
        try:
            req = urllib.request.Request(url, data=b"", headers={"User-Agent": "DroneCommandCenter"})
            with urllib.request.urlopen(req, timeout=5.0) as resp:
                msg = resp.read().decode("utf-8")
                self._log(f"Status reset log flash: {msg}")
                return True
        except Exception as e:
            self._log(f"Gagal mereset log flash: {e}")
            return False
