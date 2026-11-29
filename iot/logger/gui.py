#!/usr/bin/env python3
"""
gui.py - Antarmuka Grafis Terpadu Drone Command Center.

Fitur Terpadu:
  1. Pixhawk Telemetry Router & Flight Data Logger (MAVLink ke CSV & UDP Splitter).
  2. ESP32-CAM Live Video Streamer (MJPEG Streaming real-time via Pillow & Tkinter).
  3. ESP32 Stepper Motor Controller & Dropper Logger (CW, CCW, Drop, Emergency Stop).
  4. Perekaman Otomatis ke Database SQLite (merged_telemetry.db) dan Berkas CSV setiap pergerakan motor.

Jalankan dengan:
  uv run python logger/gui.py
"""

import io
import os
import sys
import threading
import time
import tkinter as tk
import urllib.request
from datetime import datetime
from tkinter import messagebox, scrolledtext, ttk

# Pastikan direktori skrip terbaca dalam sys.path
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import config
import serial.tools.list_ports
from connection import classify_port
from database import db_instance
from main import run_logger
from stepper_client import StepperClient
from telemetry_router import TelemetryRouter

# Pustaka pengolah citra Pillow
try:
    from PIL import Image, ImageTk
    PILLOW_AVAILABLE = True
except ImportError:
    PILLOW_AVAILABLE = False


class UnifiedDroneGUI:
    def __init__(self, root):
        self.root = root
        self.root.title("Drone Command Center - Telemetry, Stepper & Live Camera Logger")
        self.root.geometry("980x840")
        self.root.minsize(900, 720)

        # Inisialisasi tema
        self.style = ttk.Style()
        try:
            self.style.theme_use("clam")
        except Exception:
            pass

        # State Modul Pixhawk
        self.is_running = False
        self.router_instance = None
        self.stop_event = threading.Event()
        self.logger_thread = None
        self.current_outdir = None

        # State Modul Stepper & Kamera ESP32
        self.snapshot_dir = os.path.join(SCRIPT_DIR, "snapshots")
        os.makedirs(self.snapshot_dir, exist_ok=True)

        self.stepper_client = StepperClient(
            log_callback=self.log,
            status_callback=self._on_stepper_status_update,
            snapshot_dir=self.snapshot_dir
        )
        default_stepper_csv = os.path.join(SCRIPT_DIR, "stepper_events.csv")
        self.stepper_client.set_local_log_path(default_stepper_csv)

        # State Video Streaming ESP32-CAM
        self.is_streaming = False
        self.stream_stop_event = threading.Event()
        self.stream_thread = None
        self.current_photo_image = None

        self._build_ui()
        self.refresh_ports()

        # Tangani penutupan jendela
        self.root.protocol("WM_DELETE_WINDOW", self.on_close)

    def _build_ui(self):
        main_frame = ttk.Frame(self.root, padding="10")
        main_frame.pack(fill=tk.BOTH, expand=True)

        header_frame = ttk.Frame(main_frame)
        header_frame.pack(fill=tk.X, pady=(0, 6))

        title_label = ttk.Label(
            header_frame,
            text="🚁 Drone Command Center - Ground Control System",
            font=("Segoe UI", 15, "bold")
        )
        title_label.pack(anchor=tk.W)

        subtitle_label = ttk.Label(
            header_frame,
            text="Telemetri Penerbangan MAVLink Pixhawk, Live Feed Kamera ESP32-CAM, dan Pengendali Stepper Dropper.",
            font=("Segoe UI", 9)
        )
        subtitle_label.pack(anchor=tk.W)

        self.notebook = ttk.Notebook(main_frame)
        self.notebook.pack(fill=tk.BOTH, expand=False, pady=(0, 8))

        self.tab_pixhawk = ttk.Frame(self.notebook, padding="8")
        self.notebook.add(self.tab_pixhawk, text="  🚁 Pixhawk Flight Logger  ")
        self._build_pixhawk_tab(self.tab_pixhawk)

        self.tab_stepper_cam = ttk.Frame(self.notebook, padding="8")
        self.notebook.add(self.tab_stepper_cam, text="  🌱 ESP32 Stepper & Live Camera  ")
        self._build_stepper_cam_tab(self.tab_stepper_cam)

        log_group_box = ttk.LabelFrame(main_frame, text=" Monitor Aktivitas Sistem & Log Real-time ", padding="6")
        log_group_box.pack(fill=tk.BOTH, expand=True)

        self.log_text = scrolledtext.ScrolledText(
            log_group_box,
            wrap=tk.WORD,
            height=7,
            bg="#18181b",
            fg="#e4e4e7",
            insertbackground="white",
            font=("Consolas", 9)
        )
        self.log_text.pack(fill=tk.BOTH, expand=True)

    # =========================================================================
    # TAB 1: KONTROL PIXHAWK TELEMETRY
    # =========================================================================
    def _build_pixhawk_tab(self, parent):
        conn_group = ttk.LabelFrame(parent, text=" 1. Pengaturan Koneksi MAVLink & Port ", padding="8")
        conn_group.pack(fill=tk.X, pady=(0, 6))

        port_row = ttk.Frame(conn_group)
        port_row.pack(fill=tk.X, pady=2)

        ttk.Label(port_row, text="Port Serial:", width=11).pack(side=tk.LEFT)
        self.port_combobox = ttk.Combobox(port_row, state="readonly", width=36)
        self.port_combobox.pack(side=tk.LEFT, padx=(0, 8))

        btn_refresh = ttk.Button(port_row, text="🔄 Refresh Port", command=self.refresh_ports)
        btn_refresh.pack(side=tk.LEFT, padx=(0, 12))

        ttk.Label(port_row, text="Baudrate:", width=9).pack(side=tk.LEFT)
        self.baud_var = tk.StringVar(value=str(config.TELEM_BAUD))
        self.baud_combobox = ttk.Combobox(
            port_row,
            textvariable=self.baud_var,
            values=["57600", "115200", "921600", "38400", "19200"],
            width=8,
            state="readonly"
        )
        self.baud_combobox.pack(side=tk.LEFT)

        mode_row = ttk.Frame(conn_group)
        mode_row.pack(fill=tk.X, pady=(6, 2))

        ttk.Label(mode_row, text="Mode Jalur:", width=11).pack(side=tk.LEFT)
        self.mode_var = tk.StringVar(value="router")

        rb_router = ttk.Radiobutton(
            mode_row,
            text="Router + Mission Planner (Bagi Serial ke MP & Logger via UDP)",
            variable=self.mode_var,
            value="router",
            command=self._on_mode_change
        )
        rb_router.pack(side=tk.LEFT, padx=(0, 15))

        rb_direct = ttk.Radiobutton(
            mode_row,
            text="Koneksi Langsung / USB (Tanpa Mission Planner)",
            variable=self.mode_var,
            value="direct",
            command=self._on_mode_change
        )
        rb_direct.pack(side=tk.LEFT)

        self.mp_hint_frame = ttk.Frame(conn_group)
        self.mp_hint_frame.pack(fill=tk.X, pady=(4, 0))
        self.mp_hint_label = ttk.Label(
            self.mp_hint_frame,
            text="👉 Di Mission Planner: Pilih koneksi UDP di pojok kanan atas, klik Connect, dan masukkan Port 14550.",
            foreground="#0284c7",
            font=("Segoe UI", 9, "italic")
        )
        self.mp_hint_label.pack(anchor=tk.W)

        log_group = ttk.LabelFrame(parent, text=" 2. Konfigurasi Logging MAVLink ", padding="8")
        log_group.pack(fill=tk.X, pady=(0, 6))

        log_opts_row = ttk.Frame(log_group)
        log_opts_row.pack(fill=tk.X)

        ttk.Label(log_opts_row, text="CSV Rate (Hz):", width=13).pack(side=tk.LEFT)
        self.csv_rate_var = tk.StringVar(value="1.0")
        self.csv_rate_cb = ttk.Combobox(
            log_opts_row,
            textvariable=self.csv_rate_var,
            values=["0.5", "1.0", "2.0", "4.0"],
            width=6,
            state="readonly"
        )
        self.csv_rate_cb.pack(side=tk.LEFT, padx=(0, 20))

        self.params_var = tk.BooleanVar(value=False)
        cb_params = ttk.Checkbutton(
            log_opts_row,
            text="Unduh Semua Parameter saat terhubung (--params)",
            variable=self.params_var
        )
        cb_params.pack(side=tk.LEFT)

        dash_frame = ttk.Frame(parent)
        dash_frame.pack(fill=tk.X, pady=(0, 6))

        self.tile_status = self._create_tile(dash_frame, "Status Telemetri", "SIAP", "#475569")
        self.tile_time = self._create_tile(dash_frame, "Durasi Rekam", "00:00:00", "#0369a1")
        self.tile_msgs = self._create_tile(dash_frame, "Total Pesan", "0", "#0f766e")
        self.tile_traffic = self._create_tile(dash_frame, "Trafik Data", "0 KB", "#b45309")

        btn_frame = ttk.Frame(parent)
        btn_frame.pack(fill=tk.X, pady=(2, 0))

        self.btn_start = tk.Button(
            btn_frame,
            text="▶ MULAI REKAM & ROUTER",
            bg="#15803d",
            fg="white",
            font=("Segoe UI", 10, "bold"),
            relief=tk.FLAT,
            padx=16,
            pady=6,
            command=self.start_operation
        )
        self.btn_start.pack(side=tk.LEFT, padx=(0, 10))

        self.btn_stop = tk.Button(
            btn_frame,
            text="⏹ BERHENTI",
            bg="#b91c1c",
            fg="white",
            font=("Segoe UI", 10, "bold"),
            relief=tk.FLAT,
            padx=16,
            pady=6,
            state=tk.DISABLED,
            command=self.stop_operation
        )
        self.btn_stop.pack(side=tk.LEFT, padx=(0, 10))

        self.btn_open_folder = ttk.Button(
            btn_frame,
            text="📂 Buka Folder Hasil CSV",
            command=self.open_output_folder
        )
        self.btn_open_folder.pack(side=tk.RIGHT)

    # =========================================================================
    # TAB 2: ESP32-CAM LIVE FEED & STEPPER DROFFER CONTROLLER
    # =========================================================================
    def _build_stepper_cam_tab(self, parent):
        two_col_frame = ttk.Frame(parent)
        two_col_frame.pack(fill=tk.BOTH, expand=True)

        left_col = ttk.Frame(two_col_frame, width=440)
        left_col.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=(0, 8))

        right_col = ttk.Frame(two_col_frame, width=460)
        right_col.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)

        cam_card = ttk.LabelFrame(left_col, text=" 📹 Live Feed Kamera ESP32-CAM ", padding="6")
        cam_card.pack(fill=tk.BOTH, expand=True, pady=(0, 6))

        self.video_label = tk.Label(
            cam_card,
            bg="#090d16",
            text="Kamera Offline / Mode Non-Cam\nKlik [Mulai Live Video] jika menggunakan ESP32-CAM.",
            fg="#94a3b8",
            font=("Segoe UI", 10),
            width=50,
            height=16
        )
        self.video_label.pack(fill=tk.BOTH, expand=True, pady=(0, 6))

        cam_btn_row = ttk.Frame(cam_card)
        cam_btn_row.pack(fill=tk.X, pady=2)

        self.btn_toggle_stream = tk.Button(
            cam_btn_row,
            text="▶ Mulai Live Video",
            bg="#0284c7",
            fg="white",
            font=("Segoe UI", 9, "bold"),
            relief=tk.FLAT,
            padx=10,
            pady=5,
            command=self.toggle_camera_stream
        )
        self.btn_toggle_stream.pack(side=tk.LEFT, padx=(0, 8))

        btn_manual_snap = tk.Button(
            cam_btn_row,
            text="📸 Tangkap Foto Manual",
            bg="#475569",
            fg="white",
            font=("Segoe UI", 9, "bold"),
            relief=tk.FLAT,
            padx=10,
            pady=5,
            command=self.manual_snapshot
        )
        btn_manual_snap.pack(side=tk.LEFT, padx=(0, 8))

        self.lbl_snap_info = ttk.Label(
            cam_card,
            text="Snapshot terakhir: Belum ada foto tersimpan",
            foreground="#64748b",
            font=("Segoe UI", 8)
        )
        self.lbl_snap_info.pack(anchor=tk.W, pady=(4, 0))

        stepper_conn_group = ttk.LabelFrame(right_col, text=" 1. Pengaturan Jalur Komunikasi ESP32 ", padding="6")
        stepper_conn_group.pack(fill=tk.X, pady=(0, 6))

        mode_frame = ttk.Frame(stepper_conn_group)
        mode_frame.pack(fill=tk.X, pady=(0, 4))

        self.stepper_conn_mode = tk.StringVar(value="http")
        rb_http = ttk.Radiobutton(
            mode_frame,
            text="Wi-Fi / HTTP (ESP32 / ESP32-CAM)",
            variable=self.stepper_conn_mode,
            value="http",
            command=self._on_stepper_conn_mode_change
        )
        rb_http.pack(side=tk.LEFT, padx=(0, 15))

        rb_serial = ttk.Radiobutton(
            mode_frame,
            text="Kabel Serial USB (COM)",
            variable=self.stepper_conn_mode,
            value="serial",
            command=self._on_stepper_conn_mode_change
        )
        rb_serial.pack(side=tk.LEFT)

        self.frame_http_inputs = ttk.Frame(stepper_conn_group)
        self.frame_http_inputs.pack(fill=tk.X, pady=2)

        ttk.Label(self.frame_http_inputs, text="IP ESP32:", width=9).pack(side=tk.LEFT)
        self.stepper_ip_entry = ttk.Entry(self.frame_http_inputs, width=15)
        self.stepper_ip_entry.pack(side=tk.LEFT, padx=(0, 8))

        ttk.Label(self.frame_http_inputs, text="Port:", width=5).pack(side=tk.LEFT)
        self.stepper_http_port_entry = ttk.Entry(self.frame_http_inputs, width=6)
        self.stepper_http_port_entry.insert(0, "80")
        self.stepper_http_port_entry.pack(side=tk.LEFT, padx=(0, 10))

        self.frame_serial_inputs = ttk.Frame(stepper_conn_group)
        ttk.Label(self.frame_serial_inputs, text="Port COM:", width=9).pack(side=tk.LEFT)
        self.stepper_port_cb = ttk.Combobox(self.frame_serial_inputs, state="readonly", width=18)
        self.stepper_port_cb.pack(side=tk.LEFT, padx=(0, 8))

        ttk.Label(self.frame_serial_inputs, text="Baud:", width=5).pack(side=tk.LEFT)
        self.stepper_baud_cb = ttk.Combobox(self.frame_serial_inputs, values=["115200", "57600"], width=8, state="readonly")
        self.stepper_baud_cb.current(0)
        self.stepper_baud_cb.pack(side=tk.LEFT, padx=(0, 10))

        self.btn_stepper_connect = ttk.Button(
            self.frame_http_inputs,
            text="🔗 Hubungkan",
            command=self.toggle_stepper_connection
        )
        self.btn_stepper_connect.pack(side=tk.LEFT)

        param_group = ttk.LabelFrame(right_col, text=" 2. Parameter Muatan Dropper & Motor Stepper ", padding="6")
        param_group.pack(fill=tk.X, pady=(0, 6))

        param_row = ttk.Frame(param_group)
        param_row.pack(fill=tk.X)

        ttk.Label(param_row, text="Muatan:", width=8).pack(side=tk.LEFT)
        self.entry_payload = ttk.Entry(param_row, width=5)
        self.entry_payload.pack(side=tk.LEFT, padx=(0, 8))

        ttk.Label(param_row, text="Langkah:", width=8).pack(side=tk.LEFT)
        self.entry_steps = ttk.Entry(param_row, width=6)
        self.entry_steps.pack(side=tk.LEFT, padx=(0, 8))

        ttk.Label(param_row, text="RPM:", width=5).pack(side=tk.LEFT)
        self.entry_rpm = ttk.Entry(param_row, width=5)
        self.entry_rpm.pack(side=tk.LEFT, padx=(0, 8))

        btn_apply_config = ttk.Button(param_row, text="💾 Terapkan", command=self.apply_stepper_config)
        btn_apply_config.pack(side=tk.LEFT)

        stepper_dash_frame = ttk.Frame(right_col)
        stepper_dash_frame.pack(fill=tk.X, pady=(0, 6))

        self.tile_step_status = self._create_tile(stepper_dash_frame, "Status Motor", "TERPUTUS", "#64748b")
        self.tile_step_drops = self._create_tile(stepper_dash_frame, "Benih Jatuh", "0", "#059669")
        self.tile_step_remaining = self._create_tile(stepper_dash_frame, "Sisa Benih", "10", "#d97706")
        self.tile_step_total_steps = self._create_tile(stepper_dash_frame, "Total Langkah", "0", "#4f46e5")

        action_group = ttk.LabelFrame(right_col, text=" 3. Kendali Operasi & Perekaman Otomatis ", padding="6")
        action_group.pack(fill=tk.X, pady=(0, 6))

        action_row = ttk.Frame(action_group)
        action_row.pack(fill=tk.X, pady=2)

        self.btn_drop_action = tk.Button(
            action_row,
            text="🌱 DROP 1 BENIH",
            bg="#16a34a",
            fg="white",
            font=("Segoe UI", 10, "bold"),
            relief=tk.FLAT,
            padx=12,
            pady=6,
            command=lambda: self.execute_motion_with_capture("DROP")
        )
        self.btn_drop_action.pack(side=tk.LEFT, padx=(0, 6))

        btn_cw = tk.Button(
            action_row,
            text="↻ Putar CW",
            bg="#0284c7",
            fg="white",
            font=("Segoe UI", 9, "bold"),
            relief=tk.FLAT,
            padx=8,
            pady=6,
            command=lambda: self.execute_motion_with_capture("CW")
        )
        btn_cw.pack(side=tk.LEFT, padx=(0, 6))

        btn_ccw = tk.Button(
            action_row,
            text="↺ Putar CCW",
            bg="#6366f1",
            fg="white",
            font=("Segoe UI", 9, "bold"),
            relief=tk.FLAT,
            padx=8,
            pady=6,
            command=lambda: self.execute_motion_with_capture("CCW")
        )
        btn_ccw.pack(side=tk.LEFT, padx=(0, 6))

        btn_stop = tk.Button(
            action_row,
            text="⏹ STOP",
            bg="#dc2626",
            fg="white",
            font=("Segoe UI", 9, "bold"),
            relief=tk.FLAT,
            padx=8,
            pady=6,
            command=lambda: self.send_stepper_cmd("STOP")
        )
        btn_stop.pack(side=tk.LEFT, padx=(0, 6))

        btn_reset_cnt = ttk.Button(action_row, text="🔄 Reset", command=lambda: self.send_stepper_cmd("RESET_COUNTER"))
        btn_reset_cnt.pack(side=tk.LEFT)

        log_sync_group = ttk.LabelFrame(right_col, text=" 4. Database SQLite & Perekaman Berkas ", padding="6")
        log_sync_group.pack(fill=tk.X, pady=(0, 4))

        sync_row = ttk.Frame(log_sync_group)
        sync_row.pack(fill=tk.X)

        btn_download_log = ttk.Button(
            sync_row,
            text="📥 Unduh CSV Flash",
            command=self.download_stepper_flash_log
        )
        btn_download_log.pack(side=tk.LEFT, padx=(0, 6))

        btn_export_db = ttk.Button(
            sync_row,
            text="📊 Ekspor NoSQL ke CSV",
            command=self.export_database_to_csv
        )
        btn_export_db.pack(side=tk.LEFT, padx=(0, 6))

        btn_open_stepper_log = ttk.Button(
            sync_row,
            text="📂 Buka Folder Foto & CSV",
            command=self.open_output_folder
        )
        btn_open_stepper_log.pack(side=tk.RIGHT)

    # =========================================================================
    # LOGIKA STREAMING LIVE VIDEO ESP32-CAM (MJPEG)
    # =========================================================================
    def toggle_camera_stream(self):
        if self.is_streaming:
            self.stop_camera_stream()
        else:
            self.start_camera_stream()

    def start_camera_stream(self):
        if not PILLOW_AVAILABLE:
            messagebox.showerror("Pillow Tidak Ditemukan", "Pustaka Pillow belum terpasang.")
            return

        host = self.stepper_ip_entry.get().strip()
        stream_url = f"http://{host}:81/stream"
        self.log(f"[STREAM] Membuka streaming MJPEG dari: {stream_url}")

        self.is_streaming = True
        self.stream_stop_event.clear()
        self.btn_toggle_stream.config(text="⏹ Hentikan Live Video", bg="#dc2626")

        def stream_worker():
            bytes_buffer = b""
            try:
                req = urllib.request.urlopen(stream_url, timeout=5.0)
                while not self.stream_stop_event.is_set():
                    bytes_buffer += req.read(4096)
                    a = bytes_buffer.find(b"\xff\xd8")
                    b = bytes_buffer.find(b"\xff\xd9")
                    if a != -1 and b != -1:
                        jpg_data = bytes_buffer[a:b+2]
                        bytes_buffer = bytes_buffer[b+2:]

                        img = Image.open(io.BytesIO(jpg_data))
                        img = img.resize((420, 315), Image.Resampling.LANCZOS)
                        photo = ImageTk.PhotoImage(img)

                        def _update_label(p=photo):
                            if self.is_streaming:
                                self.current_photo_image = p
                                self.video_label.config(image=p, text="")
                        self.root.after(0, _update_label)

                    time.sleep(0.015)
            except Exception as e:
                self.log(f"[STREAM_WARN] Koneksi stream terputus: {e}")
            finally:
                self.root.after(0, self._on_stream_stopped)

        self.stream_thread = threading.Thread(target=stream_worker, daemon=True)
        self.stream_thread.start()

    def stop_camera_stream(self):
        self.stream_stop_event.set()
        self.is_streaming = False
        self.btn_toggle_stream.config(text="▶ Mulai Live Video", bg="#0284c7")

    def _on_stream_stopped(self):
        self.is_streaming = False
        self.btn_toggle_stream.config(text="▶ Mulai Live Video", bg="#0284c7")
        self.video_label.config(image="", text="Streaming Dihentikan.\nKlik [Mulai Live Video] untuk menyambung ulang.")

    def manual_snapshot(self):
        snap_path = self.stepper_client.capture_snapshot(filename_prefix="manual")
        if snap_path:
            self.lbl_snap_info.config(text=f"Snapshot manual: {os.path.basename(snap_path)}")
            db_instance.insert_log(
                event_type="MANUAL_SNAPSHOT",
                direction="NONE",
                snapshot_path=snap_path,
                status="CAPTURED"
            )
            self.log(f"[SNAPSHOT] Foto manual disimpan ke database SQLite dan direktori: {snap_path}")
            messagebox.showinfo("Foto Tersimpan", f"Snapshot berhasil diambil dan dicatat ke database:\n{snap_path}")

    def execute_motion_with_capture(self, cmd):
        steps = self.entry_steps.get().strip()
        if not steps or not steps.isdigit():
            messagebox.showwarning("Input Langkah Kosong", "Masukkan jumlah langkah motor terlebih dahulu (misal: 2048).")
            return
        self.log(f"[KENDALI] Memulai pergerakan {cmd} ({steps} langkah)...")
        success = self.stepper_client.send_command(cmd, steps=steps)
        if success:
            last_snap = self.stepper_client.telemetry.get("latest_snapshot", "")
            if last_snap:
                self.lbl_snap_info.config(text=f"Foto event [{cmd}]: {os.path.basename(last_snap)}")
            self.log(f"[DB] Event {cmd} berhasil dicatat ke database NoSQL merged_telemetry.jsonl dan CSV.")

    def _on_stepper_conn_mode_change(self):
        mode = self.stepper_conn_mode.get()
        if mode == "http":
            self.frame_serial_inputs.pack_forget()
            self.frame_http_inputs.pack(fill=tk.X, pady=2)
            self.btn_stepper_connect.pack(side=tk.LEFT)
        else:
            self.frame_http_inputs.pack_forget()
            self.frame_serial_inputs.pack(fill=tk.X, pady=2)
            self.btn_stepper_connect.pack(side=tk.LEFT)

    def _create_tile(self, parent, title, initial_val, color):
        frame = tk.Frame(parent, bg="#f8fafc", bd=1, relief=tk.SOLID, padx=8, pady=5)
        frame.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=2)

        lbl_title = tk.Label(frame, text=title, font=("Segoe UI", 7), bg="#f8fafc", fg="#64748b")
        lbl_title.pack(anchor=tk.W)

        lbl_val = tk.Label(frame, text=initial_val, font=("Segoe UI", 11, "bold"), bg="#f8fafc", fg=color)
        lbl_val.pack(anchor=tk.W)

        return lbl_val

    def _on_mode_change(self):
        if self.mode_var.get() == "router":
            self.mp_hint_frame.pack(fill=tk.X, pady=(4, 0))
            self.btn_start.config(text="▶ MULAI REKAM & ROUTER")
        else:
            self.mp_hint_frame.pack_forget()
            self.btn_start.config(text="▶ MULAI REKAM (LANGSUNG)")

    def log(self, message):
        def _append():
            ts = datetime.now().strftime("%H:%M:%S")
            self.log_text.insert(tk.END, f"[{ts}] {message}\n")
            self.log_text.see(tk.END)
        self.root.after(0, _append)

    def refresh_ports(self):
        ports = list(serial.tools.list_ports.comports())
        port_strings = []
        selected_index = 0

        for idx, p in enumerate(ports):
            kind = classify_port(p)
            tag = " [Pixhawk/Radio]" if kind != "unknown" else ""
            desc = f"{p.device}: {p.description}{tag}"
            port_strings.append(desc)
            if kind != "unknown" and selected_index == 0:
                selected_index = idx

        if not port_strings:
            self.port_combobox["values"] = ["Tidak ada port serial terdeteksi"]
            self.port_combobox.current(0)
            self.stepper_port_cb["values"] = ["Tidak ada port"]
            self.stepper_port_cb.current(0)
        else:
            self.port_combobox["values"] = port_strings
            self.port_combobox.current(selected_index)
            self.stepper_port_cb["values"] = [p.device for p in ports]
            self.stepper_port_cb.current(0)

    def get_selected_port_name(self):
        val = self.port_combobox.get()
        if not val or "Tidak ada" in val:
            return None
        return val.split(":")[0].strip()

    def start_operation(self):
        port_name = self.get_selected_port_name()
        if not port_name:
            messagebox.showerror("Error", "Silakan tentukan Port Serial Pixhawk yang valid.")
            return

        baud = int(self.baud_var.get())
        mode = self.mode_var.get()
        csv_rate = float(self.csv_rate_var.get())
        fetch_params = self.params_var.get()

        self.is_running = True
        self.stop_event.clear()
        self.btn_start.config(state=tk.DISABLED, bg="#86efac")
        self.btn_stop.config(state=tk.NORMAL)
        self.port_combobox.config(state=tk.DISABLED)
        self.baud_combobox.config(state=tk.DISABLED)
        self.tile_status.config(text="MENGHUBUNGKAN...", fg="#d97706")

        outdir = os.path.join(SCRIPT_DIR, f"pixhawk_{datetime.now():%Y%m%d_%H%M%S}")
        self.current_outdir = outdir

        session_snap_dir = os.path.join(outdir, "snapshots")
        session_stepper_csv = os.path.join(outdir, "stepper_events.csv")
        self.stepper_client.set_snapshot_dir(session_snap_dir)
        self.stepper_client.set_local_log_path(session_stepper_csv)
        self.log(f"[SYNC] Folder sesi aktif dibuat: {outdir}")

        def worker():
            try:
                if mode == "router":
                    self.log(f"[ROUTER] Membuka port {port_name} @ {baud} baud ...")
                    self.router_instance = TelemetryRouter(
                        port=port_name,
                        baud=baud,
                        mp_port=config.ROUTER_PORT_MP,
                        logger_port=config.ROUTER_PORT_LOGGER,
                        bind_port=0,
                    )
                    self.router_instance.start_background()
                    self.log(f"[ROUTER] Berjalan! (Port lokal dinamis: {self.router_instance.actual_port})")
                    time.sleep(0.5)

                self.tile_status.config(text="MEREKAM", fg="#16a34a")
                use_router = (mode == "router")

                def on_status_update(stats):
                    def _update_ui():
                        elapsed_s = int(stats.get("elapsed", 0))
                        hrs, rem = divmod(elapsed_s, 3600)
                        mins, secs = divmod(rem, 60)
                        time_str = f"{hrs:02d}:{mins:02d}:{secs:02d}"
                        self.tile_time.config(text=time_str)
                        self.tile_msgs.config(text=f"{stats.get('total', 0)} ({stats.get('types', 0)} tipe)")

                        if self.router_instance:
                            r_stats = self.router_instance.get_stats()
                            down_kb = r_stats["bytes_down"] / 1024.0
                            up_kb = r_stats["bytes_up"] / 1024.0
                            self.tile_traffic.config(text=f"↓{down_kb:.0f}K ↑{up_kb:.0f}K")
                    self.root.after(0, _update_ui)

                run_logger(
                    conn=port_name if not use_router else f"udpin:{config.ROUTER_HOST}:{config.ROUTER_PORT_LOGGER}",
                    baud=baud if not use_router else None,
                    router=use_router,
                    csv_rate=csv_rate,
                    params=fetch_params,
                    outdir=outdir,
                    stop_event=self.stop_event,
                    status_callback=on_status_update,
                    log_callback=self.log,
                )

            except Exception as e:
                self.log(f"[ERROR] {e}")
                self.root.after(0, lambda: messagebox.showerror("Error Perekaman", str(e)))
            finally:
                self.root.after(0, self._cleanup_after_stop)

        self.logger_thread = threading.Thread(target=worker, daemon=True)
        self.logger_thread.start()

    def stop_operation(self):
        if not self.is_running:
            return
        self.log("[INFO] Menghentikan perekaman penerbangan...")
        self.tile_status.config(text="MENUTUP FILE...", fg="#d97706")
        self.stop_event.set()
        if self.router_instance:
            self.router_instance.stop()
            self.router_instance = None

    def _cleanup_after_stop(self):
        if self.router_instance:
            try:
                self.router_instance.stop()
            except Exception:
                pass
            self.router_instance = None
        self.is_running = False
        self.btn_start.config(state=tk.NORMAL, bg="#15803d")
        self.btn_stop.config(state=tk.DISABLED)
        self.port_combobox.config(state="readonly")
        self.baud_combobox.config(state="readonly")
        self.tile_status.config(text="SELESAI / IDLE", fg="#475569")
        self.log("[OK] Sesi penerbangan selesai. Berkas telemetri dan stepper tersimpan rapi.")

    def toggle_stepper_connection(self):
        if self.stepper_client.is_connected:
            self.stepper_client.disconnect()
            self.btn_stepper_connect.config(text="🔗 Hubungkan")
            self.tile_step_status.config(text="TERPUTUS", fg="#64748b")
        else:
            mode = self.stepper_conn_mode.get()
            if mode == "http":
                host = self.stepper_ip_entry.get().strip()
                if not host:
                    messagebox.showwarning("Input IP Kosong", "Masukkan alamat IP ESP32 terlebih dahulu.")
                    return
                port = int(self.stepper_http_port_entry.get().strip() or "80")
                connected = self.stepper_client.connect_http(host=host, port=port)
            else:
                port_name = self.stepper_port_cb.get().strip()
                baud = int(self.stepper_baud_cb.get().strip())
                connected = self.stepper_client.connect_serial(port_name=port_name, baudrate=baud)

            if connected:
                self.btn_stepper_connect.config(text="🔌 Putuskan")
                self.tile_step_status.config(text="TERHUBUNG", fg="#16a34a")
            else:
                messagebox.showerror("Gagal Koneksi", "Tidak dapat terhubung ke ESP32. Periksa alamat IP atau port COM.")

    def _on_stepper_status_update(self, data):
        def _update():
            status = data.get("status", "TERPUTUS")
            color = "#16a34a" if status in ("RUNNING", "IDLE", "COMPLETED") else "#64748b"
            if status == "RUNNING":
                color = "#0284c7"
            self.tile_step_status.config(text=status, fg=color)
            self.tile_step_drops.config(text=str(data.get("total_drops", 0)))
            self.tile_step_remaining.config(text=str(data.get("remaining_payload", 0)))
            self.tile_step_total_steps.config(text=str(data.get("total_steps", 0)))
        self.root.after(0, _update)

    def apply_stepper_config(self):
        try:
            payload = int(self.entry_payload.get().strip())
            steps = int(self.entry_steps.get().strip())
            rpm = int(self.entry_rpm.get().strip())
        except ValueError:
            messagebox.showerror("Format Salah", "Masukkan angka numerik valid.")
            return
        self.stepper_client.send_command("SET_CONFIG", speed=rpm, steps=steps, payload=payload)

    def send_stepper_cmd(self, cmd):
        steps = self.entry_steps.get().strip()
        self.stepper_client.send_command(cmd, steps=steps)

    def download_stepper_flash_log(self):
        target_dir = self.current_outdir if self.current_outdir and os.path.exists(self.current_outdir) else SCRIPT_DIR
        dest_file = os.path.join(target_dir, f"esp32_flash_log_{datetime.now():%Y%m%d_%H%M%S}.csv")
        success = self.stepper_client.download_flash_log(dest_file)
        if success:
            messagebox.showinfo("Unduh Sukses", f"Berkas log flash ESP32 tersimpan di:\n{dest_file}")
        else:
            messagebox.showwarning("Unduh Gagal", "Gagal mengunduh log dari ESP32.")

    def export_database_to_csv(self):
        target_dir = self.current_outdir if self.current_outdir and os.path.exists(self.current_outdir) else SCRIPT_DIR
        dest_csv = os.path.join(target_dir, f"merged_database_export_{datetime.now():%Y%m%d_%H%M%S}.csv")
        if db_instance.export_to_csv(dest_csv):
            messagebox.showinfo("Ekspor Sukses", f"Database SQLite berhasil diekspor ke CSV:\n{dest_csv}")
            self.log(f"[DB] Database SQLite berhasil diekspor ke: {dest_csv}")
        else:
            messagebox.showerror("Ekspor Gagal", "Gagal mengekspor database ke berkas CSV.")

    def open_output_folder(self):
        folder = self.current_outdir if self.current_outdir and os.path.exists(self.current_outdir) else SCRIPT_DIR
        try:
            os.startfile(folder)
        except Exception:
            messagebox.showinfo("Folder Output", f"Lokasi folder:\n{folder}")

    def on_close(self):
        if self.is_streaming:
            self.stop_camera_stream()
        if self.is_running:
            if messagebox.askyesno("Konfirmasi Keluar", "Perekaman masih berjalan. Yakin ingin keluar?"):
                self.stop_operation()
                self.stepper_client.disconnect()
                self.root.after(800, self.root.destroy)
        else:
            self.stepper_client.disconnect()
            self.root.destroy()


def main():
    root = tk.Tk()
    app = UnifiedDroneGUI(root)
    root.mainloop()


if __name__ == "__main__":
    main()
