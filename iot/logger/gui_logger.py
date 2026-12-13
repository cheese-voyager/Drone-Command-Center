import csv
import io
import json
import os
import threading
import time
import tkinter as tk
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from tkinter import filedialog, messagebox, ttk
from urllib.request import urlopen

import paho.mqtt.client as mqtt
from PIL import Image, ImageTk

try:
    from pymongo import MongoClient
    from pymongo.errors import PyMongoError
except ImportError:
    MongoClient = None
    PyMongoError = Exception

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(BASE_DIR, "mqtt_config.json")
DROP_DB_PATH = os.path.join(BASE_DIR, "drop_tests_db.json")
CAPTURE_DB_PATH = os.path.join(BASE_DIR, "camera_captures_db.json")
DEFAULT_CSV_PATH = os.path.join(BASE_DIR, "drop_history.csv")
SNAPSHOT_DIR = os.path.join(BASE_DIR, "snapshots")

CSV_FIELDNAMES = [
    "drop_id",
    "session_id",
    "timestamp",
    "local_time",
    "command",
    "type",
    "source",
    "mqtt_topic",
    "mqtt_sent",
    "node_status",
    "mongo_saved",
]

os.makedirs(SNAPSHOT_DIR, exist_ok=True)
db_lock = threading.Lock()


def load_config():
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def read_json_db(path, root_key):
    with db_lock:
        if not os.path.exists(path):
            return {root_key: []}
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)


def append_json_db(path, root_key, record):
    with db_lock:
        data = {root_key: []}
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
        data.setdefault(root_key, []).append(record)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    return len(data[root_key])


def write_json_db(path, root_key, records):
    with db_lock:
        with open(path, "w", encoding="utf-8") as f:
            json.dump({root_key: records}, f, indent=2)


def export_drop_history_csv(records, csv_path):
    with db_lock:
        with open(csv_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=CSV_FIELDNAMES, extrasaction="ignore")
            writer.writeheader()
            for idx, rec in enumerate(records, start=1):
                row = {
                    "drop_id": rec.get("drop_id", idx),
                    "session_id": rec.get("session_id", ""),
                    "timestamp": rec.get("timestamp", ""),
                    "local_time": rec.get("local_time", ""),
                    "command": rec.get("command", ""),
                    "type": rec.get("type", ""),
                    "source": rec.get("source", "gui_logger"),
                    "mqtt_topic": rec.get("mqtt_topic", "/seed/rotarychamber"),
                    "mqtt_sent": rec.get("mqtt_sent", False),
                    "node_status": rec.get("node_status", ""),
                    "mongo_saved": rec.get("mongo_saved", False),
                }
                writer.writerow(row)


class MongoStorage:
    """Wrapper around PyMongo aligned with Drone-Command-Center architecture.

    Collections:
      - flight_sessions
      - telemetry_samples
      - flight_events
    """

    def __init__(self, mongo_cfg):
        self.cfg = mongo_cfg or {}
        self.client = None
        self.db = None
        self.sessions_col = None
        self.telemetry_col = None
        self.events_col = None
        self.connected = False
        self.last_error = ""

    def connect(self):
        if MongoClient is None:
            self.connected = False
            self.last_error = "pymongo not installed"
            return False, self.last_error
        try:
            uri = self.cfg.get("uri", "mongodb://127.0.0.1:27017/")
            db_name = self.cfg.get("database", "drone_command_center")
            sessions_name = self.cfg.get("sessions_collection", "flight_sessions")
            tel_name = self.cfg.get("telemetry_collection", "telemetry_samples")
            events_name = self.cfg.get("events_collection", "flight_events")

            self.client = MongoClient(uri, serverSelectionTimeoutMS=2000)
            self.client.admin.command("ping")
            self.db = self.client[db_name]
            self.sessions_col = self.db[sessions_name]
            self.telemetry_col = self.db[tel_name]
            self.events_col = self.db[events_name]

            self.sessions_col.create_index("session_id", unique=True)
            self.telemetry_col.create_index([("session_id", 1), ("timestamp", 1)])
            self.events_col.create_index([("session_id", 1), ("timestamp", 1)])

            self.connected = True
            self.last_error = ""
            return True, f"Connected ({db_name}.{events_name})"
        except Exception as exc:
            self.connected = False
            self.last_error = str(exc)
            return False, self.last_error

    def ensure_session(self, session_id, mqtt_topic):
        if not self.connected or self.sessions_col is None:
            return False
        try:
            self.sessions_col.update_one(
                {"session_id": session_id},
                {
                    "$setOnInsert": {
                        "session_id": session_id,
                        "source": "gui_logger",
                        "mqtt_topic": mqtt_topic,
                        "started_at": datetime.now(timezone.utc).isoformat(),
                        "status": "active",
                    }
                },
                upsert=True,
            )
            return True
        except PyMongoError:
            return False

    def insert_drop(self, record):
        if not self.connected or self.events_col is None:
            return False
        try:
            doc = dict(record)
            doc.setdefault("event_type", "drop_attempt")
            doc["mongo_saved"] = True
            self.events_col.insert_one(doc)
            return True
        except PyMongoError as exc:
            self.last_error = str(exc)
            self.connected = False
            return False

    def insert_telemetry(self, session_id, payload):
        if not self.connected or self.telemetry_col is None:
            return False
        try:
            now_utc = datetime.now(timezone.utc)
            doc = {
                "session_id": session_id,
                "timestamp": now_utc.isoformat(),
                "timestamp_unix": now_utc.timestamp(),
                "source": "esp32_rotary_chamber",
                "topic": "/seed/rotarychamber",
                "data": dict(payload),
            }
            self.telemetry_col.insert_one(doc)
            return True
        except PyMongoError:
            return False

    def fetch_drops(self):
        if not self.connected or self.events_col is None:
            return []
        try:
            docs = list(
                self.events_col.find(
                    {"event_type": "drop_attempt"}, {"_id": 0}
                ).sort("timestamp", 1)
            )
            return docs
        except PyMongoError:
            return []

    def sync_records(self, records):
        if not self.connected or self.events_col is None:
            return 0
        synced = 0
        for rec in records:
            if rec.get("mongo_saved"):
                continue
            exists = self.events_col.find_one(
                {"timestamp": rec.get("timestamp"), "command": rec.get("command")}
            )
            if exists is None:
                doc = dict(rec)
                doc.setdefault("event_type", "drop_attempt")
                doc["mongo_saved"] = True
                self.events_col.insert_one(doc)
            rec["mongo_saved"] = True
            synced += 1
        return synced


class BackendApiHandler(BaseHTTPRequestHandler):
    """Lightweight HTTP JSON endpoint for backend consumption."""

    def _send_json(self, code, payload):
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/drop-tests":
            self._send_json(200, read_json_db(DROP_DB_PATH, "drop_tests"))
        elif self.path == "/api/captures":
            self._send_json(200, read_json_db(CAPTURE_DB_PATH, "captures"))
        elif self.path == "/api/status":
            self._send_json(200, {"status": "ok", "service": "drone-iot-logger"})
        else:
            self._send_json(404, {"error": "Not found"})

    def log_message(self, format, *args):
        pass  # Suppress console spam


class DroneLoggerGUI:
    def __init__(self, root):
        self.root = root
        self.root.title("Drone Command Center - IoT & Camera Logger")
        self.root.geometry("980x760")

        self.cfg = load_config()
        self.session_id = f"rotary_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}"
        self.mqtt_connected = False
        self.camera_recording = False
        self.latest_node_status = "IDLE"
        self.camera_url = (
            f"http://{self.cfg['camera']['default_ip']}:{self.cfg['camera']['port']}"
            f"{self.cfg['camera']['capture_path']}"
        )
        self.current_photo = None
        self.mongo = MongoStorage(self.cfg.get("mongodb", {}))

        self._build_ui()
        self._connect_mongodb()
        self._load_drop_history()
        self._start_mqtt()
        self._start_api_server()
        self._schedule_camera_loop()

    def _build_ui(self):
        top = ttk.Frame(self.root, padding=10)
        top.pack(fill=tk.X)

        self.mqtt_label = ttk.Label(top, text="MQTT: Disconnected", foreground="red")
        self.mqtt_label.pack(side=tk.LEFT, padx=5)

        self.mongo_label = ttk.Label(top, text="MongoDB: Connecting...", foreground="orange")
        self.mongo_label.pack(side=tk.LEFT, padx=(12, 5))

        ttk.Label(top, text="Camera Capture URL:").pack(side=tk.LEFT, padx=(15, 5))
        self.cam_url_var = tk.StringVar(value=self.camera_url)
        ttk.Entry(top, textvariable=self.cam_url_var, width=32).pack(side=tk.LEFT, padx=5)

        telemetry_bar = ttk.LabelFrame(
            self.root, text="Rotary Chamber Stream (/seed/rotarychamber)", padding=6
        )
        telemetry_bar.pack(fill=tk.X, padx=10, pady=(0, 5))
        self.telemetry_label = ttk.Label(
            telemetry_bar,
            text="Waiting for telemetry on /seed/rotarychamber ...",
            foreground="#333333",
        )
        self.telemetry_label.pack(side=tk.LEFT, padx=5)

        ctrl = ttk.LabelFrame(self.root, text="Drop Test & Camera Controls", padding=10)
        ctrl.pack(fill=tk.X, padx=10, pady=5)

        ttk.Button(ctrl, text="One-Click Drop Test (CW)", command=self.on_drop_test).pack(
            side=tk.LEFT, padx=5
        )
        ttk.Button(ctrl, text="Reset Stepper (CCW)", command=lambda: self.send_cmd("CCW")).pack(
            side=tk.LEFT, padx=5
        )
        ttk.Button(ctrl, text="Turn ON Live Camera", command=self.on_camera_on).pack(
            side=tk.LEFT, padx=5
        )
        ttk.Button(ctrl, text="Turn OFF Live Camera", command=self.on_camera_off).pack(
            side=tk.LEFT, padx=5
        )

        self.rec_btn = ttk.Button(
            ctrl, text="Start 1s Capture", command=self.toggle_camera_recording
        )
        self.rec_btn.pack(side=tk.RIGHT, padx=5)

        db_ctrl = ttk.LabelFrame(self.root, text="Drop History Storage (CSV & MongoDB)", padding=8)
        db_ctrl.pack(fill=tk.X, padx=10, pady=(0, 5))

        ttk.Button(db_ctrl, text="Export Drop History to CSV...", command=self.on_export_csv).pack(
            side=tk.LEFT, padx=5
        )
        ttk.Button(
            db_ctrl, text="Save / Sync Local to MongoDB", command=self.on_sync_mongodb
        ).pack(side=tk.LEFT, padx=5)
        ttk.Button(db_ctrl, text="Reconnect MongoDB", command=self._connect_mongodb).pack(
            side=tk.LEFT, padx=5
        )
        ttk.Button(db_ctrl, text="Refresh History", command=self._load_drop_history).pack(
            side=tk.LEFT, padx=5
        )

        self.drop_count_label = ttk.Label(db_ctrl, text="Total Drops: 0")
        self.drop_count_label.pack(side=tk.RIGHT, padx=8)

        main = ttk.Frame(self.root, padding=10)
        main.pack(fill=tk.BOTH, expand=True)

        cam_frame = ttk.LabelFrame(main, text="Live Camera Preview (1s Interval)", padding=5)
        cam_frame.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=(0, 5))
        self.cam_canvas = ttk.Label(cam_frame, text="Camera Feed Offline", anchor=tk.CENTER)
        self.cam_canvas.pack(fill=tk.BOTH, expand=True)

        log_frame = ttk.LabelFrame(main, text="Event & Database Log", padding=5)
        log_frame.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True, padx=(5, 0))
        self.log_text = tk.Text(log_frame, height=12, width=45, state=tk.DISABLED)
        self.log_text.pack(fill=tk.BOTH, expand=True)

        hist_frame = ttk.LabelFrame(self.root, text="Recorded Drop History", padding=6)
        hist_frame.pack(fill=tk.BOTH, expand=True, padx=10, pady=(0, 10))

        cols = ("drop_id", "local_time", "command", "mqtt_sent", "mongo_saved", "node_status")
        self.history_tree = ttk.Treeview(hist_frame, columns=cols, show="headings", height=6)
        headings = {
            "drop_id": "#",
            "local_time": "Local Time",
            "command": "Command",
            "mqtt_sent": "MQTT Sent",
            "mongo_saved": "MongoDB",
            "node_status": "Node Status",
        }
        widths = {
            "drop_id": 50,
            "local_time": 180,
            "command": 90,
            "mqtt_sent": 90,
            "mongo_saved": 90,
            "node_status": 130,
        }
        for c in cols:
            self.history_tree.heading(c, text=headings[c])
            self.history_tree.column(c, width=widths[c], anchor=tk.CENTER)

        scrollbar = ttk.Scrollbar(hist_frame, orient=tk.VERTICAL, command=self.history_tree.yview)
        self.history_tree.configure(yscrollcommand=scrollbar.set)
        self.history_tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)

    def log(self, msg):
        ts = datetime.now().strftime("%H:%M:%S")
        self.log_text.configure(state=tk.NORMAL)
        self.log_text.insert(tk.END, f"[{ts}] {msg}\n")
        self.log_text.see(tk.END)
        self.log_text.configure(state=tk.DISABLED)

    def _start_mqtt(self):
        mcfg = self.cfg["mqtt"]
        self.mqtt_client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2, client_id=mcfg["client_id"]
        )
        self.mqtt_client.on_connect = self._on_mqtt_connect
        self.mqtt_client.on_disconnect = self._on_mqtt_disconnect
        self.mqtt_client.on_message = self._on_mqtt_message

        def connect_loop():
            try:
                self.mqtt_client.connect(mcfg["broker"], mcfg["port"], 60)
                self.mqtt_client.loop_forever()
            except Exception as exc:
                self.root.after(0, self.log, f"MQTT error: {exc}")

        threading.Thread(target=connect_loop, daemon=True).start()

    def _connect_mongodb(self):
        ok, detail = self.mongo.connect()
        if ok:
            rotary_topic = self.cfg["mqtt"]["topics"].get("rotary_chamber", "/seed/rotarychamber")
            self.mongo.ensure_session(self.session_id, rotary_topic)
            self.mongo_label.config(text="MongoDB: Connected", foreground="green")
            self.log(f"MongoDB {detail} | session={self.session_id}")
        else:
            self.mongo_label.config(text="MongoDB: Disconnected", foreground="red")
            self.log(f"MongoDB unavailable ({detail}); using local JSON/CSV")

    def _get_csv_path(self):
        csv_cfg = self.cfg.get("csv", {})
        filename = csv_cfg.get("drop_history_file", "drop_history.csv")
        return os.path.join(BASE_DIR, filename)

    def _get_all_drop_records(self):
        local_records = read_json_db(DROP_DB_PATH, "drop_tests").get("drop_tests", [])
        if self.mongo.connected:
            mongo_records = self.mongo.fetch_drops()
            if len(mongo_records) >= len(local_records):
                return mongo_records
        return local_records

    def _load_drop_history(self):
        records = self._get_all_drop_records()
        for item in self.history_tree.get_children():
            self.history_tree.delete(item)
        for idx, rec in enumerate(records, start=1):
            self.history_tree.insert(
                "",
                tk.END,
                values=(
                    rec.get("drop_id", idx),
                    rec.get("local_time", rec.get("timestamp", "")),
                    rec.get("command", ""),
                    "Yes" if rec.get("mqtt_sent") else "No",
                    "Yes" if rec.get("mongo_saved") else "No",
                    rec.get("node_status", ""),
                ),
            )
        self.drop_count_label.config(text=f"Total Drops: {len(records)}")

    def on_export_csv(self):
        records = self._get_all_drop_records()
        if not records:
            messagebox.showinfo("Export CSV", "No drop history records to export yet.")
            return
        default_name = f"drop_history_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        filepath = filedialog.asksaveasfilename(
            title="Save Drop History as CSV",
            initialdir=BASE_DIR,
            initialfile=default_name,
            defaultextension=".csv",
            filetypes=[("CSV files", "*.csv"), ("All files", "*.*")],
        )
        if not filepath:
            return
        export_drop_history_csv(records, filepath)
        self.log(f"Exported {len(records)} drop records to {filepath}")

    def on_sync_mongodb(self):
        if not self.mongo.connected:
            self._connect_mongodb()
        if not self.mongo.connected:
            messagebox.showwarning(
                "MongoDB Offline",
                f"Cannot sync to MongoDB:\n{self.mongo.last_error}",
            )
            return
        records = read_json_db(DROP_DB_PATH, "drop_tests").get("drop_tests", [])
        synced = self.mongo.sync_records(records)
        write_json_db(DROP_DB_PATH, "drop_tests", records)
        if self.cfg.get("csv", {}).get("auto_save", True):
            export_drop_history_csv(records, self._get_csv_path())
        self._load_drop_history()
        self.log(f"Synced {synced} local drop records to MongoDB")

    def _on_mqtt_connect(self, client, userdata, flags, reason_code, properties=None):
        self.mqtt_connected = True
        topics = self.cfg["mqtt"]["topics"]
        for key in ("gateway_status", "s3_status", "s3_camera", "drop_event", "rotary_chamber"):
            if key in topics:
                client.subscribe(topics[key])
        self.root.after(
            0, lambda: self.mqtt_label.config(text="MQTT: Connected", foreground="green")
        )
        self.root.after(0, self.log, "Connected to MQTT broker & subscribed to /seed/rotarychamber")

    def _on_mqtt_disconnect(self, client, userdata, flags, reason_code, properties=None):
        self.mqtt_connected = False
        self.root.after(
            0, lambda: self.mqtt_label.config(text="MQTT: Disconnected", foreground="red")
        )

    def _on_mqtt_message(self, client, userdata, msg):
        payload = msg.payload.decode("utf-8", errors="replace")
        topic = msg.topic
        topics = self.cfg["mqtt"]["topics"]

        if topic == topics.get("s3_camera"):
            try:
                data = json.loads(payload)
                if "capture_url" in data:
                    self.root.after(0, self.cam_url_var.set, data["capture_url"])
            except json.JSONDecodeError:
                pass
        elif topic == topics.get("rotary_chamber"):
            try:
                data = json.loads(payload)
                event_name = data.get("event", "telemetry")
                status_val = data.get("status", "IDLE")
                drop_cnt = data.get("drop_count", 0)
                steps_rem = data.get("steps_remaining", 0)
                rssi = data.get("rssi", 0)
                ip_addr = data.get("ip", "-")
                self.latest_node_status = f"{event_name}:{status_val}"

                summary = (
                    f"Event: {event_name} | Status: {status_val} | "
                    f"Drops: {drop_cnt} | Steps: {steps_rem} | "
                    f"RSSI: {rssi} dBm | IP: {ip_addr}"
                )
                self.root.after(0, lambda s=summary: self.telemetry_label.config(text=s))

                if self.mongo.connected:
                    threading.Thread(
                        target=self.mongo.insert_telemetry,
                        args=(self.session_id, data),
                        daemon=True,
                    ).start()

                if event_name != "telemetry":
                    self.root.after(0, self.log, f"{topic}: {payload}")
                return
            except json.JSONDecodeError:
                pass

        self.root.after(0, self.log, f"{topic}: {payload}")

    def send_cmd(self, cmd):
        topics = self.cfg["mqtt"]["topics"]
        gw_topic = topics["gateway_cmd"]
        rc_cmd_topic = topics.get("rotary_chamber_cmd")
        if self.mqtt_connected:
            self.mqtt_client.publish(gw_topic, cmd)
            self.log(f"Sent MQTT -> {gw_topic}: {cmd}")
            if rc_cmd_topic:
                self.mqtt_client.publish(rc_cmd_topic, cmd)
                self.log(f"Sent MQTT -> {rc_cmd_topic}: {cmd}")
        else:
            self.log(f"MQTT offline, could not send: {cmd}")

    def on_drop_test(self):
        self.send_cmd("CW")
        existing = read_json_db(DROP_DB_PATH, "drop_tests").get("drop_tests", [])
        next_id = len(existing) + 1
        now_utc = datetime.now(timezone.utc)
        rotary_topic = self.cfg["mqtt"]["topics"].get("rotary_chamber", "/seed/rotarychamber")

        record = {
            "drop_id": next_id,
            "session_id": self.session_id,
            "timestamp": now_utc.isoformat(),
            "timestamp_unix": now_utc.timestamp(),
            "local_time": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "command": "CW",
            "type": "one_click_drop_test",
            "event_type": "drop_attempt",
            "source": "gui_logger",
            "mqtt_topic": rotary_topic,
            "mqtt_sent": self.mqtt_connected,
            "node_status": self.latest_node_status,
            "mongo_saved": False,
        }

        if self.mongo.connected:
            record["mongo_saved"] = self.mongo.insert_drop(record)

        count = append_json_db(DROP_DB_PATH, "drop_tests", record)
        all_records = read_json_db(DROP_DB_PATH, "drop_tests").get("drop_tests", [])

        if self.cfg.get("csv", {}).get("auto_save", True):
            csv_path = self._get_csv_path()
            export_drop_history_csv(all_records, csv_path)

        self._load_drop_history()
        mongo_msg = "MongoDB OK" if record["mongo_saved"] else "MongoDB offline (local saved)"
        self.log(f"Recorded drop #{count} | {mongo_msg} | CSV updated")

    def on_camera_on(self):
        self.send_cmd("CAM_ON")
        if not self.camera_recording:
            self.toggle_camera_recording()

    def on_camera_off(self):
        self.send_cmd("CAM_OFF")
        if self.camera_recording:
            self.toggle_camera_recording()

    def toggle_camera_recording(self):
        self.camera_recording = not self.camera_recording
        self.rec_btn.config(
            text="Stop 1s Capture" if self.camera_recording else "Start 1s Capture"
        )
        self.log(
            "1s camera capture STARTED" if self.camera_recording else "1s camera capture STOPPED"
        )

    def _schedule_camera_loop(self):
        if self.camera_recording:
            threading.Thread(target=self._capture_once, daemon=True).start()
        interval_ms = int(self.cfg["camera"].get("interval_seconds", 1.0) * 1000)
        self.root.after(interval_ms, self._schedule_camera_loop)

    def _capture_once(self):
        url = self.cam_url_var.get().strip()
        try:
            with urlopen(url, timeout=2) as resp:
                img_bytes = resp.read()
            ts_str = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S_%f")[:-3]
            filename = f"cap_{ts_str}.jpg"
            filepath = os.path.join(SNAPSHOT_DIR, filename)
            with open(filepath, "wb") as f:
                f.write(img_bytes)

            record = {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "filename": filename,
                "filepath": filepath,
                "source_url": url,
                "size_bytes": len(img_bytes),
            }
            append_json_db(CAPTURE_DB_PATH, "captures", record)

            img = Image.open(io.BytesIO(img_bytes))
            img.thumbnail((360, 270))
            self.root.after(0, self._update_preview, img)
        except Exception as exc:
            self.root.after(0, self.log, f"Capture error: {exc}")

    def _update_preview(self, pil_img):
        self.current_photo = ImageTk.PhotoImage(pil_img)
        self.cam_canvas.config(image=self.current_photo, text="")

    def _start_api_server(self):
        api_cfg = self.cfg["backend_api"]
        server = ThreadingHTTPServer((api_cfg["host"], api_cfg["port"]), BackendApiHandler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.log(f"Backend JSON API listening on port {api_cfg['port']}")


if __name__ == "__main__":
    root = tk.Tk()
    app = DroneLoggerGUI(root)
    root.mainloop()
