"""ESP32 dropper tiruan untuk tes: server HTTP sungguhan di localhost, tanpa perangkat keras.

Meniru perilaku firmware `iot/stepper_esp32`:
- GET  /api/status                  -> telemetri JSON
- POST /api/control?cmd=...         -> DROP, CW, CCW, STOP (parameter lewat query string)
- DROP saat stok 0 diam-diam tidak melakukan apa-apa, tapi balasannya tetap {"status": "ok"}
- DROP/CW saat motor berputar membatalkan putaran lama dan memulai yang baru
"""
import json
import socket
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse


class FakeEsp32:
    def __init__(self, run_seconds: float = 0.05, payload: int = 10):
        self.run_seconds = run_seconds  # berapa lama "motor berputar" (cepat, bukan fisika asli)
        self.status_text = "IDLE"
        self.total_drops = 0
        self.remaining_payload = payload
        self.speed_rpm = 5
        self.steps_per_drop = 2048
        self.commands: list[dict[str, str]] = []  # query setiap POST /api/control
        self._running_until = 0.0
        self._lock = threading.Lock()
        self._server = ThreadingHTTPServer(("127.0.0.1", 0), self._make_handler())
        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)

    # ---------- siklus hidup ----------
    @property
    def url(self) -> str:
        return f"http://127.0.0.1:{self._server.server_address[1]}"

    def start(self) -> "FakeEsp32":
        self._thread.start()
        return self

    def stop(self) -> None:
        self._server.shutdown()
        self._server.server_close()

    # ---------- bantuan untuk tes ----------
    def set_running(self, seconds: float) -> None:
        """Pura-pura motor sedang berputar (misalnya diperintah dari tempat lain)."""
        with self._lock:
            self._begin(seconds)

    def cmds(self) -> list[str]:
        return [c.get("cmd", "") for c in self.commands]

    # ---------- perilaku firmware ----------
    def _begin(self, seconds: float) -> None:
        self.status_text = "RUNNING"
        self._running_until = time.monotonic() + seconds

    def _refresh(self) -> None:
        if self.status_text == "RUNNING" and time.monotonic() >= self._running_until:
            self.status_text = "COMPLETED"

    def snapshot(self) -> dict:
        with self._lock:
            self._refresh()
            return {
                "status": self.status_text,
                "speed_rpm": self.speed_rpm,
                "total_drops": self.total_drops,
                "remaining_payload": self.remaining_payload,
                "steps_per_drop": self.steps_per_drop,
            }

    def control(self, query: dict[str, str]) -> None:
        with self._lock:
            self._refresh()
            self.commands.append(query)
            if int(query.get("speed", 0)) > 0:
                self.speed_rpm = max(1, min(15, int(query["speed"])))
            if "payload" in query:
                self.remaining_payload = int(query["payload"])
            cmd = query.get("cmd", "")
            if cmd == "DROP":
                if self.remaining_payload > 0:
                    self.total_drops += 1
                    self.remaining_payload -= 1
                    self._begin(self.run_seconds)
            elif cmd in ("CW", "CCW"):
                self._begin(self.run_seconds)
            elif cmd == "STOP":
                self.status_text = "STOPPED"
                self._running_until = 0.0

    def _make_handler(self):
        esp = self

        class Handler(BaseHTTPRequestHandler):
            def _reply(self, payload: dict, code: int = 200) -> None:
                body = json.dumps(payload).encode()
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def do_GET(self):
                if urlparse(self.path).path == "/api/status":
                    self._reply(esp.snapshot())
                else:
                    self._reply({"error": "not found"}, 404)

            def do_POST(self):
                url = urlparse(self.path)
                if url.path != "/api/control":
                    self._reply({"error": "not found"}, 404)
                    return
                query = {k: v[0] for k, v in parse_qs(url.query).items()}
                esp.control(query)
                self._reply({"status": "ok", "action": query.get("cmd", "")})

            def log_message(self, *args):  # diam, jangan penuhi output pytest
                pass

        return Handler


def closed_port_url() -> str:
    """Alamat yang pasti menolak koneksi (untuk tes ESP32 mati / tidak terjangkau)."""
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    return f"http://127.0.0.1:{port}"
