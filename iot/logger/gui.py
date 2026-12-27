#!/usr/bin/env python3
"""
gui.py - Antarmuka Grafis (GUI) Sederhana untuk Telemetry Router & Data Logger Pixhawk.

Jalankan dengan:
  uv run python logger/gui.py
"""

import os
import queue
import sys
import threading
import time
import tkinter as tk
from datetime import datetime
from tkinter import filedialog, messagebox, scrolledtext, ttk

try:
    import cv2
    from PIL import Image, ImageTk
except ImportError:
    cv2 = None
    Image = None
    ImageTk = None

# Pastikan modul lokal terbaca
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import serial.tools.list_ports
import config
from connection import classify_port
from telemetry_router import TelemetryRouter
from main import connect_mavlink, record_session, default_outdir, LOG_OUTPUT_DIR
from hardware_config import (
    BATTERY_MAH_CHOICES,
    DEFAULT_BATTERY_MAH,
    DEFAULT_GPS,
    DEFAULT_PIXHAWK,
    HARDWARE_STATUS_CHOICES,
    save_hardware_config,
)
from stepper_client import StepperClient


class TelemetryLoggerGUI:
    def __init__(self, root):
        self.root = root
        self.root.title("Drone Command Center - Flight Logger & Telemetry Router")
        self.root.geometry("1040x760")
        self.root.minsize(760, 560)

        # Style & Thema
        self.style = ttk.Style()
        try:
            self.style.theme_use("clam")
        except Exception:
            pass

        # State aplikasi
        self.is_connected = False
        self.is_connecting = False
        self.is_recording = False
        self.router_instance = None
        self.master = None
        self.conn_kind = None
        self.conn_use_router = True
        self.stop_event = threading.Event()
        self.logger_thread = None
        self.current_outdir = None
        self.camera_capture = None
        self.camera_running = False
        self.camera_photo = None
        self.camera_frame_queue = None
        self.snapshot_dir = os.path.join(SCRIPT_DIR, "snapshots")
        os.makedirs(self.snapshot_dir, exist_ok=True)
        self.stepper_client = StepperClient(
            log_callback=self.log,
            status_callback=self._on_stepper_status_update,
            snapshot_dir=self.snapshot_dir,
            auto_capture=False,
        )
        self.stepper_client.set_local_log_path(os.path.join(SCRIPT_DIR, "stepper_events.csv"))

        self._build_ui()
        self.refresh_ports()

        # Handle window close
        self.root.protocol("WM_DELETE_WINDOW", self.on_close)

    def _build_ui(self):
        # Scrollable content keeps every section reachable on short displays.
        shell = ttk.Frame(self.root, padding="6")
        shell.pack(fill=tk.BOTH, expand=True)
        shell.rowconfigure(0, weight=1)
        shell.columnconfigure(0, weight=1)

        content_canvas = tk.Canvas(shell, highlightthickness=0, borderwidth=0)
        content_scrollbar = ttk.Scrollbar(shell, orient=tk.VERTICAL, command=content_canvas.yview)
        content_canvas.configure(yscrollcommand=content_scrollbar.set)
        content_canvas.grid(row=0, column=0, sticky="nsew")
        content_scrollbar.grid(row=0, column=1, sticky="ns")

        main_frame = ttk.Frame(content_canvas, padding="4")
        main_frame.columnconfigure(0, weight=1)
        self._content_window = content_canvas.create_window(
            (0, 0), window=main_frame, anchor="nw"
        )

        def update_scroll_region(_event=None):
            content_canvas.configure(scrollregion=content_canvas.bbox("all"))

        def fit_content_width(event):
            content_canvas.itemconfigure(self._content_window, width=event.width)

        main_frame.bind("<Configure>", update_scroll_region)
        content_canvas.bind("<Configure>", fit_content_width)

        def scroll_content(event):
            content_canvas.yview_scroll(int(-event.delta / 120), "units")

        content_canvas.bind_all("<MouseWheel>", scroll_content)
        self._content_canvas = content_canvas

        # 1. Header
        header_frame = ttk.Frame(main_frame)
        header_frame.grid(row=0, column=0, sticky="ew", pady=(0, 5))

        title_label = ttk.Label(
            header_frame,
            text="🚁 Pixhawk Telemetry & Data Logger",
            font=("Segoe UI", 16, "bold")
        )
        title_label.pack(anchor=tk.W)

        subtitle_label = ttk.Label(
            header_frame,
            text="Merekam data penerbangan ke CSV dan membagi koneksi MAVLink ke Mission Planner secara simultan.",
            font=("Segoe UI", 9)
        )
        subtitle_label.pack(anchor=tk.W)

        # 2. Pengaturan Koneksi (Card)
        conn_group = ttk.LabelFrame(main_frame, text=" 1. Pengaturan Koneksi & Perangkat ", padding="10")
        conn_group.grid(row=1, column=0, sticky="ew", pady=(0, 5))

        # Baris Port & Baud
        port_row = ttk.Frame(conn_group)
        port_row.pack(fill=tk.X, pady=2)

        ttk.Label(port_row, text="Port Serial:", width=12).pack(side=tk.LEFT)
        self.port_combobox = ttk.Combobox(port_row, state="readonly", width=42)
        self.port_combobox.pack(side=tk.LEFT, padx=(0, 8))

        btn_refresh = ttk.Button(port_row, text="🔄 Refresh Port", command=self.refresh_ports)
        btn_refresh.pack(side=tk.LEFT, padx=(0, 15))

        ttk.Label(port_row, text="Baudrate:", width=10).pack(side=tk.LEFT)
        self.baud_var = tk.StringVar(value=str(config.TELEM_BAUD))
        self.baud_combobox = ttk.Combobox(
            port_row,
            textvariable=self.baud_var,
            values=["57600", "115200", "921600", "38400", "19200"],
            width=10,
            state="readonly"
        )
        self.baud_combobox.pack(side=tk.LEFT)

        # Mode Operasi
        mode_row = ttk.Frame(conn_group)
        mode_row.pack(fill=tk.X, pady=(8, 2))

        ttk.Label(mode_row, text="Mode Koneksi:", width=12).pack(side=tk.LEFT)
        self.mode_var = tk.StringVar(value="router")

        rb_router = ttk.Radiobutton(
            mode_row,
            text="Router + Mission Planner (Membagi COM6 ke MP dan Logger via UDP)",
            variable=self.mode_var,
            value="router",
            command=self._on_mode_change
        )
        rb_router.pack(side=tk.LEFT, padx=(0, 15))

        rb_direct = ttk.Radiobutton(
            mode_row,
            text="Langsung / USB (Tanpa Mission Planner)",
            variable=self.mode_var,
            value="direct",
            command=self._on_mode_change
        )
        rb_direct.pack(side=tk.LEFT)

        # Petunjuk Mission Planner
        self.mp_hint_frame = ttk.Frame(conn_group)
        self.mp_hint_frame.pack(fill=tk.X, pady=(8, 0))
        self.mp_hint_label = ttk.Label(
            self.mp_hint_frame,
            text="Di Mission Planner: Pilih koneksi UDP di pojok kanan atas, klik Connect, dan masukkan Port 14550.",
            foreground="#0066cc",
            font=("Segoe UI", 9, "italic")
        )
        self.mp_hint_label.pack(anchor=tk.W)

        # 3. Pengaturan Logger (Card)
        log_group = ttk.LabelFrame(main_frame, text=" 2. Pengaturan Perekaman ", padding="10")
        log_group.grid(row=2, column=0, sticky="ew", pady=(0, 5))

        log_opts_row = ttk.Frame(log_group)
        log_opts_row.pack(fill=tk.X)

        ttk.Label(log_opts_row, text="CSV Rate (Hz):", width=14).pack(side=tk.LEFT)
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

        hw_opts_row = ttk.Frame(log_group)
        hw_opts_row.pack(fill=tk.X, pady=(8, 0))

        ttk.Label(hw_opts_row, text="Pixhawk:").pack(side=tk.LEFT, padx=(0, 4))
        self.pixhawk_var = tk.StringVar(value=DEFAULT_PIXHAWK)
        self.pixhawk_cb = ttk.Combobox(
            hw_opts_row,
            textvariable=self.pixhawk_var,
            values=list(HARDWARE_STATUS_CHOICES),
            width=7,
            state="readonly",
        )
        self.pixhawk_cb.pack(side=tk.LEFT, padx=(0, 14))

        ttk.Label(hw_opts_row, text="GPS:").pack(side=tk.LEFT, padx=(0, 4))
        self.gps_var = tk.StringVar(value=DEFAULT_GPS)
        self.gps_cb = ttk.Combobox(
            hw_opts_row,
            textvariable=self.gps_var,
            values=list(HARDWARE_STATUS_CHOICES),
            width=7,
            state="readonly",
        )
        self.gps_cb.pack(side=tk.LEFT, padx=(0, 14))

        ttk.Label(hw_opts_row, text="Battery (mAh):").pack(side=tk.LEFT, padx=(0, 4))
        self.battery_var = tk.StringVar(value=str(DEFAULT_BATTERY_MAH))
        self.battery_cb = ttk.Combobox(
            hw_opts_row,
            textvariable=self.battery_var,
            values=[str(v) for v in BATTERY_MAH_CHOICES],
            width=7,
            state="readonly",
        )
        self.battery_cb.pack(side=tk.LEFT, padx=(0, 14))

        ttk.Button(
            hw_opts_row,
            text="💾 Simpan ke Folder Log...",
            command=self.save_hardware_to_folder,
        ).pack(side=tk.LEFT)

        # 4. Status Dashboard Tiles
        dash_frame = ttk.Frame(main_frame)
        dash_frame.grid(row=3, column=0, sticky="ew", pady=(0, 5))

        self.tile_status = self._create_tile(dash_frame, "Status", "SIAP", "#4a5568")
        self.tile_time = self._create_tile(dash_frame, "Durasi Rekam", "00:00:00", "#2b6cb0")
        self.tile_msgs = self._create_tile(dash_frame, "Total Pesan", "0", "#2c7a7b")
        self.tile_traffic = self._create_tile(dash_frame, "Trafik Router", "0 KB", "#744210")

        # 5. Tombol Aksi (2 Langkah: Hubungkan dulu, lalu Mulai Rekam)
        btn_frame = ttk.Frame(main_frame)
        btn_frame.grid(row=4, column=0, sticky="ew", pady=(0, 5))

        self.btn_connect = tk.Button(
            btn_frame,
            text="🔌 HUBUNGKAN DRONE",
            bg="#1565c0",
            fg="white",
            font=("Segoe UI", 10, "bold"),
            relief=tk.FLAT,
            padx=14,
            pady=8,
            command=self.toggle_connection
        )
        self.btn_connect.pack(side=tk.LEFT, padx=(0, 8))

        self.btn_start = tk.Button(
            btn_frame,
            text="▶ MULAI REKAM",
            bg="#a5d6a7",
            fg="white",
            font=("Segoe UI", 10, "bold"),
            relief=tk.FLAT,
            padx=14,
            pady=8,
            state=tk.DISABLED,
            command=self.start_recording
        )
        self.btn_start.pack(side=tk.LEFT, padx=(0, 8))

        self.btn_stop = tk.Button(
            btn_frame,
            text="⏹ BERHENTI REKAM",
            bg="#ef9a9a",
            fg="white",
            font=("Segoe UI", 10, "bold"),
            relief=tk.FLAT,
            padx=14,
            pady=8,
            state=tk.DISABLED,
            command=self.stop_recording
        )
        self.btn_stop.pack(side=tk.LEFT, padx=(0, 8))

        self.btn_open_folder = ttk.Button(
            btn_frame,
            text="📂 Buka Folder Hasil CSV",
            command=self.open_output_folder
        )
        self.btn_open_folder.pack(side=tk.RIGHT, pady=4)

        stepper_tabs = ttk.Notebook(main_frame)
        stepper_tabs.grid(row=5, column=0, sticky="ew", pady=(0, 5))
        stepper_tab = ttk.Frame(stepper_tabs, padding="6")
        stepper_tabs.add(stepper_tab, text="ESP32 Stepper / Dropper")
        self._build_stepper_tab(stepper_tab)

        # 6. Tab area: pisahkan log dan kamera agar kontrol utama tetap lega.
        monitor_tabs = ttk.Notebook(main_frame, height=220)
        monitor_tabs.grid(row=6, column=0, sticky="ew")

        log_group_box = ttk.LabelFrame(monitor_tabs, text=" Log Aktivitas & Monitor ", padding="4")
        log_group_box.rowconfigure(0, weight=1)
        log_group_box.columnconfigure(0, weight=1)
        log_group_box.configure(height=220)
        log_group_box.grid_propagate(False)
        monitor_tabs.add(log_group_box, text="Log & Monitor")

        self.log_text = scrolledtext.ScrolledText(
            log_group_box,
            wrap=tk.WORD,
            height=6,
            bg="#1e1e1e",
            fg="#d4d4d4",
            insertbackground="white",
            font=("Consolas", 9)
        )
        self.log_text.grid(row=0, column=0, sticky="nsew")

        camera_panel = ttk.Frame(monitor_tabs, padding="6")
        monitor_tabs.add(camera_panel, text="Live Camera")
        camera_panel.columnconfigure(0, weight=1)
        camera_panel.rowconfigure(2, weight=1)
        camera_panel.configure(height=220)
        camera_panel.grid_propagate(False)
        camera_title = ttk.Label(
            camera_panel, text="Live Camera ESP32-S3", font=("Segoe UI", 10, "bold")
        )
        camera_title.grid(row=0, column=0, sticky="w", pady=(0, 5))

        camera_controls = ttk.Frame(camera_panel)
        camera_controls.grid(row=1, column=0, sticky="ew", pady=(0, 5))
        camera_controls.columnconfigure(0, weight=1)
        self.camera_url_var = tk.StringVar(value="http://192.168.4.1/stream")
        self.camera_url_entry = ttk.Entry(camera_controls, textvariable=self.camera_url_var)
        self.camera_url_entry.grid(row=0, column=0, sticky="ew", padx=(0, 5))
        self.camera_connect_button = ttk.Button(
            camera_controls, text="Connect", command=self.toggle_camera
        )
        self.camera_connect_button.grid(row=0, column=1)

        self.camera_view = tk.Label(
            camera_panel,
            text="Masukkan URL stream MJPEG ESP32-S3\nlalu tekan Connect",
            bg="#111827",
            fg="#e5e7eb",
            font=("Segoe UI", 10),
            justify=tk.CENTER,
            anchor=tk.CENTER,
        )
        self.camera_view.grid(row=2, column=0, sticky="nsew")
        self.camera_status_var = tk.StringVar(value="Kamera terputus")
        ttk.Label(camera_panel, textvariable=self.camera_status_var).grid(
            row=3, column=0, sticky="w", pady=(4, 0)
        )

    def toggle_camera(self):
        if self.camera_running:
            self.stop_camera()
            return
        if cv2 is None or Image is None or ImageTk is None:
            messagebox.showerror(
                "Camera dependency missing",
                "Live camera needs OpenCV and Pillow. Install them in the iot environment first.",
            )
            self.camera_status_var.set("OpenCV/Pillow belum terpasang")
            return

        url = self.camera_url_var.get().strip()
        if not url:
            messagebox.showwarning("URL kosong", "Masukkan URL stream kamera ESP32-S3.")
            return

        self.camera_running = True
        self.camera_connect_button.config(text="Stop")
        self.camera_url_entry.config(state=tk.DISABLED)
        self.camera_status_var.set("Menghubungkan...")
        self.camera_frame_queue = queue.Queue(maxsize=1)
        threading.Thread(target=self._camera_worker, args=(url,), daemon=True).start()
        self.root.after(50, self._update_camera_preview)

    def _camera_worker(self, url):
        capture = None
        try:
            if cv2 is None:
                raise RuntimeError("OpenCV belum terpasang di environment IoT.")
            capture = cv2.VideoCapture(url)
            self.camera_capture = capture
            if not capture.isOpened():
                raise RuntimeError("Stream tidak dapat dibuka. Periksa URL dan jaringan kamera.")

            self.root.after(0, lambda: self.camera_status_var.set("Live"))
            while self.camera_running:
                ok, frame = capture.read()
                if not ok:
                    raise RuntimeError("Tidak menerima frame dari kamera.")

                height, width = frame.shape[:2]
                scale = min(640 / width, 360 / height, 1.0)
                if scale < 1.0:
                    frame = cv2.resize(frame, (int(width * scale), int(height * scale)))
                frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                image = Image.fromarray(frame)
                try:
                    self.camera_frame_queue.put_nowait(image)
                except queue.Full:
                    try:
                        self.camera_frame_queue.get_nowait()
                    except queue.Empty:
                        pass
                    self.camera_frame_queue.put_nowait(image)
        except Exception as exc:
            if self.camera_running:
                self.root.after(0, lambda error=str(exc): self._camera_failed(error))
        finally:
            if capture is not None:
                capture.release()
            self.camera_capture = None

    def _update_camera_preview(self):
        if not self.camera_running:
            return
        try:
            image = self.camera_frame_queue.get_nowait()
        except (queue.Empty, AttributeError):
            image = None
        if image is not None and ImageTk is not None:
            self.camera_photo = ImageTk.PhotoImage(image=image)
            self.camera_view.config(image=self.camera_photo, text="")
        self.root.after(50, self._update_camera_preview)

    def _camera_failed(self, message):
        self.stop_camera()
        self.camera_status_var.set(f"Gagal: {message}")
        self.camera_view.config(image="", text="Stream kamera tidak tersedia")
        self.camera_photo = None

    def stop_camera(self):
        self.camera_running = False
        capture = self.camera_capture
        if capture is not None:
            capture.release()
        self.camera_connect_button.config(text="Connect")
        self.camera_url_entry.config(state=tk.NORMAL)
        self.camera_status_var.set("Kamera terputus")
        self.camera_view.config(image="", text="Masukkan URL stream MJPEG ESP32-S3\\nlalu tekan Connect")
        self.camera_photo = None

    def _build_stepper_tab(self, tab):
        connection_row = ttk.Frame(tab)
        connection_row.pack(fill=tk.X, pady=(0, 6))
        ttk.Label(connection_row, text="Mode:").pack(side=tk.LEFT)
        self.stepper_mode = tk.StringVar(value="http")
        ttk.Radiobutton(connection_row, text="Wi-Fi / HTTP", variable=self.stepper_mode,
                        value="http", command=self._on_stepper_mode_change).pack(side=tk.LEFT, padx=5)
        ttk.Radiobutton(connection_row, text="USB Serial", variable=self.stepper_mode,
                        value="serial", command=self._on_stepper_mode_change).pack(side=tk.LEFT, padx=5)

        self.stepper_http_frame = ttk.Frame(tab)
        self.stepper_http_frame.pack(fill=tk.X, pady=2)
        ttk.Label(self.stepper_http_frame, text="ESP32 IP:").pack(side=tk.LEFT)
        self.stepper_ip_entry = ttk.Entry(self.stepper_http_frame, width=18)
        self.stepper_ip_entry.insert(0, "192.168.4.1")
        self.stepper_ip_entry.pack(side=tk.LEFT, padx=5)
        ttk.Label(self.stepper_http_frame, text="Port:").pack(side=tk.LEFT)
        self.stepper_port_entry = ttk.Entry(self.stepper_http_frame, width=6)
        self.stepper_port_entry.insert(0, "80")
        self.stepper_port_entry.pack(side=tk.LEFT, padx=5)

        self.stepper_serial_frame = ttk.Frame(tab)
        ttk.Label(self.stepper_serial_frame, text="Serial port:").pack(side=tk.LEFT)
        self.stepper_serial_port = ttk.Combobox(self.stepper_serial_frame, state="readonly", width=16)
        self.stepper_serial_port.pack(side=tk.LEFT, padx=5)
        ttk.Label(self.stepper_serial_frame, text="Baud:").pack(side=tk.LEFT)
        self.stepper_baud = ttk.Combobox(self.stepper_serial_frame, values=["115200", "57600"], width=8, state="readonly")
        self.stepper_baud.current(0)
        self.stepper_baud.pack(side=tk.LEFT, padx=5)
        self.stepper_serial_frame.pack_forget()

        self.stepper_connect_button = ttk.Button(connection_row, text="Connect", command=self.toggle_stepper_connection)
        self.stepper_connect_button.pack(side=tk.RIGHT)
        ttk.Button(connection_row, text="Refresh Ports", command=self.refresh_ports).pack(side=tk.RIGHT, padx=5)

        controls = ttk.Frame(tab)
        controls.pack(fill=tk.X, pady=4)
        ttk.Label(controls, text="Steps:").pack(side=tk.LEFT)
        self.stepper_steps = ttk.Entry(controls, width=8)
        self.stepper_steps.insert(0, "2048")
        self.stepper_steps.pack(side=tk.LEFT, padx=4)
        ttk.Label(controls, text="RPM:").pack(side=tk.LEFT)
        self.stepper_rpm = ttk.Entry(controls, width=6)
        self.stepper_rpm.insert(0, "5")
        self.stepper_rpm.pack(side=tk.LEFT, padx=4)
        ttk.Label(controls, text="Payload:").pack(side=tk.LEFT)
        self.stepper_payload = ttk.Entry(controls, width=6)
        self.stepper_payload.insert(0, "10")
        self.stepper_payload.pack(side=tk.LEFT, padx=4)
        ttk.Button(controls, text="Set Config", command=self.apply_stepper_config).pack(side=tk.LEFT, padx=4)

        actions = ttk.Frame(tab)
        actions.pack(fill=tk.X, pady=4)
        for label, command in (("CW", "CW"), ("CCW", "CCW"), ("DROP", "DROP"),
                               ("STOP", "STOP"), ("Reset Counters", "RESET_COUNTER")):
            ttk.Button(actions, text=label, command=lambda cmd=command: self.send_stepper_cmd(cmd)).pack(side=tk.LEFT, padx=3)
        ttk.Button(actions, text="Download Device Log", command=self.download_stepper_log).pack(side=tk.RIGHT, padx=3)

        status_row = ttk.Frame(tab)
        status_row.pack(fill=tk.X, pady=(4, 0))
        self.stepper_status_label = ttk.Label(status_row, text="Disconnected")
        self.stepper_status_label.pack(side=tk.LEFT)
        self.stepper_stats_label = ttk.Label(status_row, text="Drops: 0 | Payload: 10 | Steps: 0")
        self.stepper_stats_label.pack(side=tk.RIGHT)

    def _on_stepper_mode_change(self):
        if self.stepper_mode.get() == "http":
            self.stepper_serial_frame.pack_forget()
            self.stepper_http_frame.pack(fill=tk.X, pady=2)
        else:
            self.stepper_http_frame.pack_forget()
            self.stepper_serial_frame.pack(fill=tk.X, pady=2)

    def _on_stepper_status_update(self, data):
        def update():
            self.stepper_status_label.config(text=f"ESP32: {data.get('status', 'UNKNOWN')}")
            self.stepper_stats_label.config(
                text=f"Drops: {data.get('total_drops', 0)} | Payload: {data.get('remaining_payload', 0)} | Steps: {data.get('total_steps', 0)}"
            )
        try:
            self.root.after(0, update)
        except tk.TclError:
            pass

    def toggle_stepper_connection(self):
        if self.stepper_client.is_connected:
            self.stepper_client.disconnect()
            self.stepper_connect_button.config(text="Connect")
            return
        if self.stepper_mode.get() == "http":
            host = self.stepper_ip_entry.get().strip()
            try:
                port = int(self.stepper_port_entry.get().strip() or "80")
            except ValueError:
                messagebox.showwarning("Invalid Port", "Port must be numeric.")
                return
            connected = bool(host) and self.stepper_client.connect_http(host, port)
        else:
            port = self.stepper_serial_port.get().strip()
            connected = bool(port) and self.stepper_client.connect_serial(port, int(self.stepper_baud.get()))
        if connected:
            self.stepper_connect_button.config(text="Disconnect")
        else:
            messagebox.showerror("Connection Failed", "Could not connect to the ESP32.")

    def send_stepper_cmd(self, command):
        if not self.stepper_client.is_connected:
            messagebox.showwarning("ESP32 Disconnected", "Connect to the ESP32 first.")
            return
        try:
            steps = int(self.stepper_steps.get().strip() or "2048")
            rpm = int(self.stepper_rpm.get().strip() or "5")
        except ValueError:
            messagebox.showwarning("Invalid Values", "Steps and RPM must be integers.")
            return
        self.stepper_client.send_command(command, steps=steps, speed=rpm)

    def apply_stepper_config(self):
        if not self.stepper_client.is_connected:
            messagebox.showwarning("ESP32 Disconnected", "Connect to the ESP32 first.")
            return
        try:
            steps = int(self.stepper_steps.get().strip())
            rpm = int(self.stepper_rpm.get().strip())
            payload = int(self.stepper_payload.get().strip())
        except ValueError:
            messagebox.showwarning("Invalid Values", "Steps, RPM, and payload must be integers.")
            return
        self.stepper_client.send_command("SET_CONFIG", steps=steps, speed=rpm, payload=payload)

    def download_stepper_log(self):
        if not self.stepper_client.is_connected:
            messagebox.showwarning("ESP32 Disconnected", "Connect to the ESP32 first.")
            return
        output_dir = self.current_outdir or LOG_OUTPUT_DIR
        os.makedirs(output_dir, exist_ok=True)
        path = os.path.join(output_dir, f"stepper_log_{datetime.now():%Y%m%d_%H%M%S}.csv")
        if self.stepper_client.download_flash_log(path):
            messagebox.showinfo("Log Downloaded", f"Saved device log to:\n{path}")
        else:
            messagebox.showerror("Download Failed", "Could not download the ESP32 log.")

    def _create_tile(self, parent, title, initial_val, color):
        frame = tk.Frame(parent, bg="#f7fafc", bd=1, relief=tk.SOLID, padx=10, pady=6)
        frame.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=3)

        lbl_title = tk.Label(frame, text=title, font=("Segoe UI", 8), bg="#f7fafc", fg="#718096")
        lbl_title.pack(anchor=tk.W)

        lbl_val = tk.Label(frame, text=initial_val, font=("Segoe UI", 12, "bold"), bg="#f7fafc", fg=color)
        lbl_val.pack(anchor=tk.W)

        return lbl_val

    def _on_mode_change(self):
        if self.mode_var.get() == "router":
            self.mp_hint_frame.pack(fill=tk.X, pady=(8, 0))
        else:
            self.mp_hint_frame.pack_forget()

    def log(self, message):
        """Append log message to the log box safely from any thread."""
        def _append():
            ts = datetime.now().strftime("%H:%M:%S")
            self.log_text.insert(tk.END, f"[{ts}] {message}\n")
            self.log_text.see(tk.END)
        self.root.after(0, _append)

    def refresh_ports(self):
        """Scan and populate COM ports."""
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
            self.stepper_serial_port["values"] = []
            self.log("[WARN] Tidak ditemukan port serial. Pastikan kabel/radio terpasang.")
        else:
            self.port_combobox["values"] = port_strings
            self.port_combobox.current(selected_index)
            self.stepper_serial_port["values"] = [p.device for p in ports]
            self.stepper_serial_port.current(0)
            self.log(f"[INFO] Ditemukan {len(port_strings)} port serial.")

    def get_selected_port_name(self):
        val = self.port_combobox.get()
        if not val or "Tidak ada" in val:
            return None
        return val.split(":")[0].strip()

    def toggle_connection(self):
        if self.is_connecting:
            return
        if self.is_connected:
            self.disconnect_drone()
        else:
            self.connect_drone()

    def connect_drone(self):
        port_name = self.get_selected_port_name()
        if not port_name:
            messagebox.showerror("Error", "Silakan pilih Port Serial yang valid.")
            return

        baud = int(self.baud_var.get())
        use_router = (self.mode_var.get() == "router")

        self.is_connecting = True
        self.btn_connect.config(state=tk.DISABLED, text="⏳ MENGHUBUNGKAN...", bg="#90caf9")
        self.btn_start.config(state=tk.DISABLED, bg="#a5d6a7")
        self.port_combobox.config(state=tk.DISABLED)
        self.baud_combobox.config(state=tk.DISABLED)
        self.tile_status.config(text="MENGHUBUNGKAN...", fg="#d69e2e")

        def worker():
            router_inst = None
            try:
                if use_router:
                    self.log(f"[ROUTER] Membuka {port_name} @ {baud} baud ...")
                    router_inst = TelemetryRouter(
                        port=port_name,
                        baud=baud,
                        mp_port=config.ROUTER_PORT_MP,
                        logger_port=config.ROUTER_PORT_LOGGER,
                        bind_port=0,
                    )
                    router_inst.start_background()
                    self.log(f"[ROUTER] Aktif (port dinamis: {router_inst.actual_port}). Mission Planner: UDP 14550.")
                    time.sleep(0.3)

                conn_arg = f"udpin:{config.ROUTER_HOST}:{config.ROUTER_PORT_LOGGER}" if use_router else port_name
                baud_arg = None if use_router else baud

                master, kind, _, _ = connect_mavlink(
                    conn=conn_arg,
                    baud=baud_arg,
                    router=use_router,
                    log_callback=self.log,
                )

                def _on_connected():
                    self.is_connecting = False
                    self.is_connected = True
                    self.router_instance = router_inst
                    self.master = master
                    self.conn_kind = kind
                    self.conn_use_router = use_router
                    self.btn_connect.config(state=tk.NORMAL, text="🔌 PUTUSKAN KONEKSI", bg="#e65100")
                    self.btn_start.config(state=tk.NORMAL, bg="#2e7d32")
                    self.tile_status.config(text=f"TERHUBUNG (Sys {master.target_system})", fg="#1565c0")
                    self.log("[SIAP] Drone terhubung! Klik '▶ MULAI REKAM' saat siap merekam.")
                    self._poll_router_traffic()

                self.root.after(0, _on_connected)

            except Exception as e:
                err_msg = str(e)
                if router_inst:
                    try:
                        router_inst.stop()
                    except Exception:
                        pass
                self.log(f"[ERROR] Gagal terhubung: {err_msg}")

                def _on_connect_fail():
                    self.is_connecting = False
                    self.is_connected = False
                    self.btn_connect.config(state=tk.NORMAL, text="🔌 HUBUNGKAN DRONE", bg="#1565c0")
                    self.port_combobox.config(state="readonly")
                    self.baud_combobox.config(state="readonly")
                    self.tile_status.config(text="GAGAL TERHUBUNG", fg="#c62828")
                    messagebox.showerror("Gagal Terhubung ke Drone", err_msg)

                self.root.after(0, _on_connect_fail)

        threading.Thread(target=worker, daemon=True).start()

    def _poll_router_traffic(self):
        if not self.is_connected:
            return
        if self.router_instance and not self.is_recording:
            r_stats = self.router_instance.get_stats()
            down_kb = r_stats["bytes_down"] / 1024.0
            up_kb = r_stats["bytes_up"] / 1024.0
            self.tile_traffic.config(text=f"↓{down_kb:.0f}K ↑{up_kb:.0f}K")
        self.root.after(1000, self._poll_router_traffic)

    def disconnect_drone(self):
        if self.is_recording:
            messagebox.showwarning("Peringatan", "Hentikan perekaman terlebih dahulu sebelum memutus koneksi.")
            return
        self.log("[INFO] Memutus koneksi drone dan router...")
        self.is_connected = False
        if self.master:
            try:
                self.master.close()
            except Exception:
                pass
            self.master = None
        if self.router_instance:
            try:
                self.router_instance.stop()
            except Exception:
                pass
            self.router_instance = None

        self.btn_connect.config(state=tk.NORMAL, text="🔌 HUBUNGKAN DRONE", bg="#1565c0")
        self.btn_start.config(state=tk.DISABLED, bg="#a5d6a7")
        self.btn_stop.config(state=tk.DISABLED, bg="#ef9a9a")
        self.port_combobox.config(state="readonly")
        self.baud_combobox.config(state="readonly")
        self.tile_status.config(text="TERPUTUS / SIAP", fg="#4a5568")
        self.log("[OK] Koneksi diputus.")

    def start_recording(self):
        if not self.is_connected or not self.master or self.is_recording:
            return

        csv_rate = float(self.csv_rate_var.get())
        fetch_params = self.params_var.get()
        hardware_spec = {
            "pixhawk": self.pixhawk_var.get(),
            "gps": self.gps_var.get(),
            "battery_mah": int(self.battery_var.get()),
        }

        self.is_recording = True
        self.stop_event.clear()
        self.btn_connect.config(state=tk.DISABLED, bg="#90caf9")
        self.btn_start.config(state=tk.DISABLED, bg="#a5d6a7")
        self.btn_stop.config(state=tk.NORMAL, bg="#c62828")
        self.pixhawk_cb.config(state=tk.DISABLED)
        self.gps_cb.config(state=tk.DISABLED)
        self.battery_cb.config(state=tk.DISABLED)
        self.tile_status.config(text="MEREKAM", fg="#27ae60")
        self.tile_time.config(text="00:00:00")
        self.tile_msgs.config(text="0")

        outdir = default_outdir()
        self.current_outdir = outdir

        def on_status_update(stats):
            def _update_ui():
                elapsed_s = int(stats.get("elapsed", 0))
                hrs, rem = divmod(elapsed_s, 3600)
                mins, secs = divmod(rem, 60)
                self.tile_time.config(text=f"{hrs:02d}:{mins:02d}:{secs:02d}")
                self.tile_msgs.config(text=f"{stats.get('total', 0)} ({stats.get('types', 0)} tipe)")

                if self.router_instance:
                    r_stats = self.router_instance.get_stats()
                    down_kb = r_stats["bytes_down"] / 1024.0
                    up_kb = r_stats["bytes_up"] / 1024.0
                    self.tile_traffic.config(text=f"↓{down_kb:.0f}K ↑{up_kb:.0f}K")
            self.root.after(0, _update_ui)

        def worker():
            try:
                record_session(
                    master=self.master,
                    kind=self.conn_kind,
                    router=self.conn_use_router,
                    csv_rate=csv_rate,
                    params=fetch_params,
                    outdir=outdir,
                    stop_event=self.stop_event,
                    status_callback=on_status_update,
                    log_callback=self.log,
                    close_master=False,
                    hardware_spec=hardware_spec,
                )
            except Exception as e:
                err_msg = str(e)
                self.log(f"[ERROR] {err_msg}")
                self.root.after(0, lambda: messagebox.showerror("Error Perekaman", err_msg))
            finally:
                self.root.after(0, self._cleanup_after_recording)

        self.logger_thread = threading.Thread(target=worker, daemon=True)
        self.logger_thread.start()

    def stop_recording(self):
        if not self.is_recording:
            return
        self.log("[INFO] Menghentikan perekaman & menyimpan file CSV/JSON...")
        self.tile_status.config(text="MENYIMPAN...", fg="#d69e2e")
        self.btn_stop.config(state=tk.DISABLED, bg="#ef9a9a")
        self.stop_event.set()

    def _cleanup_after_recording(self):
        self.is_recording = False
        self.btn_stop.config(state=tk.DISABLED, bg="#ef9a9a")
        self.pixhawk_cb.config(state="readonly")
        self.gps_cb.config(state="readonly")
        self.battery_cb.config(state="readonly")
        if self.is_connected and self.master:
            self.btn_connect.config(state=tk.NORMAL, text="🔌 PUTUSKAN KONEKSI", bg="#e65100")
            self.btn_start.config(state=tk.NORMAL, bg="#2e7d32")
            self.tile_status.config(text=f"TERHUBUNG (Sys {self.master.target_system})", fg="#1565c0")
        else:
            self.btn_connect.config(state=tk.NORMAL, text="🔌 HUBUNGKAN DRONE", bg="#1565c0")
            self.btn_start.config(state=tk.DISABLED, bg="#a5d6a7")
            self.tile_status.config(text="TERPUTUS / SIAP", fg="#4a5568")
        self.log("[OK] Sesi rekaman selesai. Seluruh file CSV & flight_summary.json tersimpan.")

    def save_hardware_to_folder(self):
        os.makedirs(LOG_OUTPUT_DIR, exist_ok=True)
        initial = (
            self.current_outdir
            if self.current_outdir and os.path.exists(self.current_outdir)
            else LOG_OUTPUT_DIR
        )
        folder = filedialog.askdirectory(initialdir=initial, title="Pilih Folder Sesi Log")
        if not folder:
            return
        try:
            out_path = save_hardware_config(
                folder,
                self.pixhawk_var.get(),
                self.gps_var.get(),
                int(self.battery_var.get()),
            )
            self.log(f"[OK] Hardware config tersimpan: {out_path}")
        except Exception as exc:
            messagebox.showerror("Gagal Menyimpan Hardware Config", str(exc))

    def open_output_folder(self):
        os.makedirs(LOG_OUTPUT_DIR, exist_ok=True)
        folder = self.current_outdir if self.current_outdir and os.path.exists(self.current_outdir) else LOG_OUTPUT_DIR
        try:
            os.startfile(folder)
        except Exception:
            messagebox.showinfo("Folder Output", f"Lokasi folder:\n{folder}")

    def on_close(self):
        if self.is_recording:
            if messagebox.askyesno("Konfirmasi Keluar", "Perekaman masih berjalan. Yakin ingin berhenti dan keluar?"):
                self.stop_recording()
                self.root.after(800, self._force_close)
        else:
            self.stepper_client.disconnect()
            self.stop_camera()
            if self.is_connected:
                self.disconnect_drone()
            self.root.destroy()

    def _force_close(self):
        self.stepper_client.disconnect()
        self.stop_camera()
        self.disconnect_drone()
        self.root.destroy()


def main():
    root = tk.Tk()
    app = TelemetryLoggerGUI(root)
    root.mainloop()


if __name__ == "__main__":
    main()
