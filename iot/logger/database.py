"""
database.py - Pengelola Database NoSQL Ringan (JSON Lines / Document Store).

Menyimpan setiap dokumen kejadian pergerakan motor stepper, tangkapan foto kamera,
dan telemetri penerbangan ke dalam berkas JSON Lines (`merged_telemetry.jsonl`)
yang ringan tanpa memerlukan server basis data SQL maupun daemon eksternal.
"""

import csv
import json
import os
import threading
import uuid
from datetime import datetime

DEFAULT_DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "merged_telemetry.jsonl")


class MergedDatabase:
    def __init__(self, db_path=None):
        self.db_path = db_path or DEFAULT_DB_PATH
        self.lock = threading.Lock()
        self._init_db()

    def _init_db(self):
        """Memastikan berkas dokumen NoSQL tersedia."""
        with self.lock:
            os.makedirs(os.path.dirname(os.path.abspath(self.db_path)), exist_ok=True)
            if not os.path.exists(self.db_path):
                with open(self.db_path, "w", encoding="utf-8"):
                    pass

    def insert_log(
        self,
        event_type,
        direction="NONE",
        steps=0,
        drops_count=0,
        remaining_payload=0,
        speed_rpm=5,
        snapshot_path="",
        pixhawk_lat=None,
        pixhawk_lon=None,
        pixhawk_alt=None,
        pixhawk_battery=None,
        status="IDLE"
    ):
        """Menyisipkan satu dokumen JSON baru ke dalam koleksi NoSQL lokal."""
        now_epoch = datetime.now().timestamp()
        now_iso = datetime.now().isoformat(timespec="milliseconds")
        doc_id = uuid.uuid4().hex[:12]

        document = {
            "_id": doc_id,
            "timestamp_iso": now_iso,
            "epoch_ms": now_epoch,
            "event_type": event_type,
            "direction": direction,
            "steps": steps,
            "drops_count": drops_count,
            "remaining_payload": remaining_payload,
            "speed_rpm": speed_rpm,
            "snapshot_path": snapshot_path,
            "pixhawk": {
                "lat": pixhawk_lat,
                "lon": pixhawk_lon,
                "alt": pixhawk_alt,
                "battery": pixhawk_battery
            },
            "status": status
        }

        with self.lock:
            try:
                with open(self.db_path, "a", encoding="utf-8") as f:
                    f.write(json.dumps(document, ensure_ascii=False) + "\n")
                return doc_id
            except Exception as e:
                print(f"[NOSQL_ERROR] Gagal menyimpan dokumen JSON: {e}")
                return None

    def export_to_csv(self, output_csv_path):
        """Mengekspor seluruh dokumen NoSQL JSONL ke berkas CSV."""
        fieldnames = [
            "_id", "timestamp_iso", "epoch_ms", "event_type", "direction",
            "steps", "drops_count", "remaining_payload", "speed_rpm",
            "snapshot_path", "pixhawk_lat", "pixhawk_lon", "pixhawk_alt",
            "pixhawk_battery", "status"
        ]

        with self.lock:
            try:
                rows = []
                if os.path.exists(self.db_path):
                    with open(self.db_path, "r", encoding="utf-8") as f:
                        for line in f:
                            line = line.strip()
                            if not line:
                                continue
                            doc = json.loads(line)
                            px = doc.get("pixhawk", {})
                            rows.append({
                                "_id": doc.get("_id", ""),
                                "timestamp_iso": doc.get("timestamp_iso", ""),
                                "epoch_ms": doc.get("epoch_ms", ""),
                                "event_type": doc.get("event_type", ""),
                                "direction": doc.get("direction", ""),
                                "steps": doc.get("steps", 0),
                                "drops_count": doc.get("drops_count", 0),
                                "remaining_payload": doc.get("remaining_payload", 0),
                                "speed_rpm": doc.get("speed_rpm", 5),
                                "snapshot_path": doc.get("snapshot_path", ""),
                                "pixhawk_lat": px.get("lat"),
                                "pixhawk_lon": px.get("lon"),
                                "pixhawk_alt": px.get("alt"),
                                "pixhawk_battery": px.get("battery"),
                                "status": doc.get("status", "")
                            })

                os.makedirs(os.path.dirname(os.path.abspath(output_csv_path)), exist_ok=True)
                with open(output_csv_path, "w", newline="", encoding="utf-8") as f:
                    writer = csv.DictWriter(f, fieldnames=fieldnames)
                    writer.writeheader()
                    writer.writerows(rows)
                return True
            except Exception as e:
                print(f"[NOSQL_ERROR] Gagal mengekspor dokumen ke CSV: {e}")
                return False


db_instance = MergedDatabase()
