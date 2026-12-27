import importlib.util
import json
from pathlib import Path

import pytest


def _load_module(name: str, filename: str):
    path = Path(__file__).resolve().parents[2] / "iot" / "logger" / filename
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(mod)
    return mod


def test_build_hardware_config_accepts_valid_combinations():
    hw = _load_module("hardware_config", "hardware_config.py")
    cfg = hw.build_hardware_config("NEW", " old ", "2800", "testflight_date_06-12-26_14-48")
    assert cfg["session_id"] == "testflight_date_06-12-26_14-48"
    assert cfg["pixhawk"] == "new"
    assert cfg["gps"] == "old"
    assert cfg["battery_mah"] == 2800
    assert isinstance(cfg["recorded_at"], str) and cfg["recorded_at"]

    cfg2 = hw.build_hardware_config("old", "new", 3300, "s2")
    assert cfg2["pixhawk"] == "old"
    assert cfg2["gps"] == "new"
    assert cfg2["battery_mah"] == 3300


@pytest.mark.parametrize(
    ("pixhawk", "gps", "battery"),
    [
        ("refurb", "new", 3300),
        ("new", "broken", 3300),
        ("new", "old", 5000),
        ("new", "old", 3300.5),
        ("new", "old", True),
        ("new", "old", "abc"),
    ],
)
def test_build_hardware_config_rejects_invalid_values(pixhawk, gps, battery):
    hw = _load_module("hardware_config", "hardware_config.py")
    with pytest.raises(ValueError):
        hw.build_hardware_config(pixhawk, gps, battery, "s1")


def test_save_and_load_hardware_config_roundtrip(tmp_path):
    hw = _load_module("hardware_config", "hardware_config.py")
    session_dir = tmp_path / "testflight_date_06-12-26_14-48"
    assert hw.load_hardware_config(session_dir) is None

    out_path = hw.save_hardware_config(session_dir, "new", "old", 2800)
    assert out_path.name == "hardware_config.json"
    assert out_path.is_file()

    loaded = hw.load_hardware_config(session_dir)
    assert loaded is not None
    assert loaded["session_id"] == "testflight_date_06-12-26_14-48"
    assert loaded["pixhawk"] == "new"
    assert loaded["gps"] == "old"
    assert loaded["battery_mah"] == 2800


def test_resolve_hardware_args():
    hw = _load_module("hardware_config", "hardware_config.py")
    assert hw.resolve_hardware_args(None, None, None) is None
    assert hw.resolve_hardware_args("old", None, None) == {
        "pixhawk": "old",
        "gps": "new",
        "battery_mah": 3300,
    }


def test_cli_direct_and_interactive(tmp_path, monkeypatch):
    hw = _load_module("hardware_config", "hardware_config.py")
    session_dir = tmp_path / "testflight_cli"

    rc = hw.main([str(session_dir), "--pixhawk", "old", "--gps", "new", "--battery", "2800"])
    assert rc == 0
    data = json.loads((session_dir / "hardware_config.json").read_text(encoding="utf-8"))
    assert data["pixhawk"] == "old"
    assert data["gps"] == "new"
    assert data["battery_mah"] == 2800

    interactive_dir = tmp_path / "testflight_interactive"
    answers = iter([str(interactive_dir), "bad", "new", "", "3300"])
    monkeypatch.setattr("builtins.input", lambda _prompt: next(answers))
    rc2 = hw.main([])
    assert rc2 == 0
    data2 = json.loads((interactive_dir / "hardware_config.json").read_text(encoding="utf-8"))
    assert data2["pixhawk"] == "new"
    assert data2["gps"] == "new"
    assert data2["battery_mah"] == 3300
