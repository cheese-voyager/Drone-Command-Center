"""Klien HTTP untuk dropper stepper di ESP32 (firmware `iot/stepper_esp32`).

API firmware:
    GET  /api/status                         -> JSON telemetri (status, total_drops, ...)
    POST /api/control?cmd=DROP&speed=&payload=   (query string, tanpa body)
"""
import http.client
import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from app.core.exceptions import DropperCommandError, DropperUnavailableError


class StepperClient:
    def __init__(self, base_url: str, timeout_s: float = 2.0):
        self._base = base_url.rstrip("/")
        self._timeout = timeout_s
        # ProxyHandler({}): jangan lewat proxy sistem, ESP32 ada di jaringan lokal
        self._opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    @property
    def base_url(self) -> str:
        return self._base

    def status(self) -> dict[str, Any]:
        """Telemetri ESP32. Contoh: {"status": "IDLE", "total_drops": 3, ...}."""
        return self._request("GET", "/api/status")

    def command(self, cmd: str, **params: int) -> dict[str, Any]:
        """Kirim perintah (DROP, CW, CCW, STOP, ...). Error kalau ESP32 tidak membalas `ok`."""
        query = urllib.parse.urlencode({"cmd": cmd, **params})
        reply = self._request("POST", f"/api/control?{query}")
        if reply.get("status") != "ok":
            raise DropperCommandError(f"ESP32 membalas {reply!r} untuk perintah {cmd}")
        return reply

    def _request(self, method: str, path: str) -> dict[str, Any]:
        # data=b"" pada POST: Content-Length 0, parameter dikirim lewat query string
        request = urllib.request.Request(
            self._base + path, method=method, data=b"" if method == "POST" else None
        )
        try:
            with self._opener.open(request, timeout=self._timeout) as response:
                raw = response.read()
        except urllib.error.HTTPError as exc:  # harus sebelum URLError (turunannya)
            raise DropperCommandError(f"ESP32 membalas HTTP {exc.code}") from exc
        except (urllib.error.URLError, http.client.HTTPException, OSError) as exc:
            raise DropperUnavailableError(
                f"ESP32 tidak terjangkau di {self._base}: {exc}"
            ) from exc
        try:
            data = json.loads(raw)
        except ValueError as exc:
            raise DropperCommandError("Balasan ESP32 bukan JSON") from exc
        if not isinstance(data, dict):
            raise DropperCommandError("Balasan ESP32 bukan objek JSON")
        return data
