"""
database.py - Pengelola Database Lokal SQLite untuk Perekaman Telemetri Terpadu (Merged Telemetry & Snapshot).

Modul ini menyimpan data pergerakan stepper motor, status muatan benih, koordinat telemetri Pixhawk,
dan berkas tangkapan kamera (snapshot) ESP32-CAM ke dalam basis data SQLite lokal.
"""

import csv
import os
import sqlite3
import threading
from datetime import datetime

DEFAULT_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "merged_telemetry.db")


class MergedDatabase:
    def __init__(self, db_path=None):
        self.db_path = db_path or DEFAULT_DB_PATH
        self.lock = threading.Lock()
        self._init_db()

    def _init_db(self):
        """Membuat struktur tabel jika belum tersedia."""
        with self.lock:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()

            cursor.execute("""
            CREATE TABLE IF NOT EXISTS stepper_camera_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp_iso TEXT NOT NULL,
                epoch_ms REAL NOT NULL,
                event_type TEXT NOT NULL,
                direction TEXT NOT NULL,
                steps INTEGER DEFAULT 0,
                drops_count INTEGER DEFAULT 0,
                remaining_payload INTEGER DEFAULT 0,
                speed_rpm INTEGER DEFAULT 10,
                snapshot_path TEXT,
                pixhawk_lat REAL,
                pixhawk_lon REAL,
                pixhawk_alt REAL,
                pixhawk_battery REAL,
                status TEXT
            );
            """)

            cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_timestamp ON stepper_camera_logs(epoch_ms);
            """)

            conn.commit()
            conn.close()

    def insert_log(
        self,
        event_type,
        direction="NONE",
        steps=0,
        drops_count=0,
        remaining_payload=0,
        speed_rpm=10,
        snapshot_path="",
        pixhawk_lat=None,
        pixhawk_lon=None,
        pixhawk_alt=None,
        pixhawk_battery=None,
        status="IDLE"
    ):
        """Menyisipkan satu baris rekaman baru ke dalam database SQLite."""
        now_epoch = datetime.now().timestamp()
        now_iso = datetime.now().isoformat(timespec="milliseconds")

        with self.lock:
            try:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                cursor.execute("""
                INSERT INTO stepper_camera_logs (
                    timestamp_iso, epoch_ms, event_type, direction, steps,
                    drops_count, remaining_payload, speed_rpm, snapshot_path,
                    pixhawk_lat, pixhawk_lon, pixhawk_alt, pixhawk_battery, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    now_iso, now_epoch, event_type, direction, steps,
                    drops_count, remaining_payload, speed_rpm, snapshot_path,
                    pixhawk_lat, pixhawk_lon, pixhawk_alt, pixhawk_battery, status
                ))
                conn.commit()
                row_id = cursor.lastrowid
                conn.close()
                return row_id
            except Exception as e:
                print(f"[DB_ERROR] Gagal menyimpan data ke SQLite: {e}")
                return None

    def export_to_csv(self, output_csv_path):
        """Mengekspor seluruh isi database SQLite ke berkas CSV."""
        with self.lock:
            try:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                cursor.execute("SELECT * FROM stepper_camera_logs ORDER BY id ASC")
                rows = cursor.fetchall()
                col_names = [description[0] for description in cursor.description]
                conn.close()

                os.makedirs(os.path.dirname(os.path.abspath(output_csv_path)), exist_ok=True)
                with open(output_csv_path, "w", newline="", encoding="utf-8") as f:
                    writer = csv.writer(f)
                    writer.writerow(col_names)
                    writer.writerows(rows)
                return True
            except Exception as e:
                print(f"[DB_ERROR] Gagal mengekspor data ke CSV: {e}")
                return False


db_instance = MergedDatabase()
