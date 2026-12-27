"""Dropper stepper ESP32 (DROPPER_MODE=stepper). ESP32 diganti server tiruan di localhost."""

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.services.stepper_service import rpm_for_thrust
from tests.mocks.fake_mavlink import global_position, heartbeat
from tests.mocks.fake_stepper import FakeEsp32, closed_port_url


@pytest.fixture
def esp():
    fake = FakeEsp32().start()
    yield fake
    fake.stop()


@pytest.fixture
def make_stepper_client(make_settings, fake_link):
    """Buat aplikasi mode stepper yang menunjuk ke `url` (ESP32 tiruan atau port mati)."""
    opened = []

    def _make(url: str, connected: bool = True) -> TestClient:
        settings = make_settings(
            dropper_mode="stepper",
            stepper_url=url,
            stepper_timeout_s=1.0,
            stepper_poll_interval_s=0.01,
        )
        client = TestClient(create_app(settings, link_factory=lambda conn: fake_link))
        client.__enter__()
        opened.append(client)
        if connected:
            drone = client.app.state.container.drone
            drone.attach_link(fake_link)
            drone.handle_message(heartbeat())
            drone.handle_message(global_position(-6.9175, 107.6191, 12.5))
        client.post("/seed/load", json={"loaded": 10})
        return client

    yield _make
    for c in opened:
        c.__exit__(None, None, None)


# ---------- pemetaan thrust -> kecepatan ----------
@pytest.mark.parametrize("thrust, rpm", [(0, 1), (50, 8), (70, 11), (100, 15)])
def test_thrust_dipetakan_ke_rpm(thrust, rpm):
    assert rpm_for_thrust(thrust) == rpm


# ---------- drop ----------
def test_drop_stepper_berhasil(make_stepper_client, esp, fake_link, wait_until):
    client = make_stepper_client(esp.url)
    container = client.app.state.container

    r = client.post("/drop")

    assert r.status_code == 200
    body = r.json()
    assert body["lat"] == pytest.approx(-6.9175)
    assert body["thrust"] == 70
    assert body["duration"] == pytest.approx(2048 * 60 / (11 * 2048))  # 1 putaran @ 11 RPM

    # ESP32 menerima DROP dengan kecepatan dari thrust dan stok = sisa benih backend
    assert esp.commands[-1] == {"cmd": "DROP", "speed": "11", "payload": "10"}
    assert esp.total_drops == 1
    # servo Pixhawk tidak dipakai di mode stepper
    assert fake_link.servo_commands == []

    assert wait_until(lambda: not container.thruster.busy)
    assert client.get("/status").json()["seed"] == {"loaded": 10, "dropped": 1, "remaining": 9}
    assert len(client.get("/drops").json()) == 1


def test_stok_esp32_disamakan_dengan_backend(make_stepper_client, esp, container_of, wait_until):
    esp.remaining_payload = 0  # ESP32 baru restart / stoknya salah
    client = make_stepper_client(esp.url)

    assert client.post("/drop").status_code == 200  # tetap jalan, stok ESP32 disamakan dulu
    assert esp.total_drops == 1
    assert wait_until(lambda: not container_of(client).thruster.busy)


def test_drop_kedua_ditolak_saat_motor_berputar(make_stepper_client, container_of, wait_until):
    esp = FakeEsp32(run_seconds=0.4).start()
    try:
        client = make_stepper_client(esp.url)
        assert client.post("/drop").status_code == 200

        r = client.post("/drop")
        assert r.status_code == 400
        assert r.json()["code"] == "busy"
        assert esp.total_drops == 1  # tidak ada DROP kedua yang sampai ke ESP32

        assert wait_until(lambda: not container_of(client).thruster.busy)
        assert client.post("/drop").status_code == 200
    finally:
        esp.stop()


def test_drop_ditolak_kalau_esp32_sedang_berputar(make_stepper_client, esp, container_of):
    client = make_stepper_client(esp.url)
    esp.set_running(5)  # misalnya diputar dari dashboard ESP32 sendiri

    r = client.post("/drop")

    assert r.status_code == 400
    assert r.json()["code"] == "busy"
    assert "DROP" not in esp.cmds()
    assert client.get("/status").json()["seed"]["dropped"] == 0
    assert not container_of(client).thruster.busy


def test_drop_gagal_kalau_esp32_tidak_terjangkau(make_stepper_client, container_of):
    client = make_stepper_client(closed_port_url())

    r = client.post("/drop")

    assert r.status_code == 502
    assert r.json()["code"] == "dropper_unreachable"
    assert client.get("/status").json()["seed"] == {"loaded": 10, "dropped": 0, "remaining": 10}
    assert client.get("/drops").json() == []
    assert not container_of(client).thruster.busy  # hak pakai dilepas, bisa dicoba lagi


def test_drop_butuh_pixhawk_terhubung(make_stepper_client, esp):
    client = make_stepper_client(esp.url, connected=False)

    r = client.post("/drop")

    assert r.status_code == 400
    assert r.json()["code"] == "drone_not_connected"
    assert esp.commands == []


def test_drop_ditolak_kalau_benih_habis(make_stepper_client, esp):
    client = make_stepper_client(esp.url)
    client.post("/seed/load", json={"loaded": 0})

    r = client.post("/drop")

    assert r.status_code == 400
    assert r.json()["code"] == "not_enough_seeds"
    assert esp.commands == []


# ---------- stop darurat ----------
def test_stop_darurat_mengirim_stop_ke_esp32(make_stepper_client, container_of, wait_until):
    esp = FakeEsp32(run_seconds=5).start()
    try:
        client = make_stepper_client(esp.url)
        client.post("/drop")
        assert container_of(client).thruster.busy

        r = client.post("/thruster/stop")

        assert r.json() == {"stopped": True}
        assert "STOP" in esp.cmds()
        assert esp.status_text == "STOPPED"
        assert wait_until(lambda: not container_of(client).thruster.busy)
    finally:
        esp.stop()


def test_stop_darurat_gagal_dilaporkan(make_stepper_client):
    client = make_stepper_client(closed_port_url())

    assert client.post("/thruster/stop").json() == {"stopped": False}


# ---------- tes thruster (penebar benih) ----------
def test_tes_penebar_memutar_stepper_tanpa_pixhawk(
    make_stepper_client, esp, container_of, wait_until
):
    client = make_stepper_client(esp.url, connected=False)

    r = client.post(
        "/thruster/test", json={"target": "seeder", "thrust_percent": 20, "duration_s": 1}
    )

    assert r.status_code == 200
    assert r.json()["pwm"] is None
    # 20% -> 4 RPM, 1 detik -> 4 * 2048 / 60 = 137 langkah
    assert esp.commands[-1] == {"cmd": "CW", "speed": "4", "steps": "137"}
    assert esp.total_drops == 0  # tes tidak dihitung sebagai drop
    assert client.get("/status").json()["seed"]["dropped"] == 0
    assert wait_until(lambda: not container_of(client).thruster.busy)


# ---------- pengaturan ----------
def test_stepper_url_harus_http(make_settings):
    with pytest.raises(ValueError):
        make_settings(dropper_mode="stepper", stepper_url="192.168.4.1")


def test_mode_bawaan_adalah_servo(make_settings):
    assert make_settings().dropper_mode == "servo"
