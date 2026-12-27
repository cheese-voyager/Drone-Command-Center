#!/usr/bin/env python3
"""hardware_config.py - Save flight hardware metadata (Pixhawk, GPS, battery) per session.

Usage:
    python hardware_config.py log_output/testflight_date_06-12-26_14-48 \
        --pixhawk new --gps old --battery 3300
    python hardware_config.py  # interactive prompts
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path
from typing import Any

HARDWARE_FILENAME = "hardware_config.json"
HARDWARE_STATUS_CHOICES = ("new", "old")
BATTERY_MAH_CHOICES = (3300, 2800)

DEFAULT_PIXHAWK = "new"
DEFAULT_GPS = "new"
DEFAULT_BATTERY_MAH = 3300


def _parse_battery_mah(value: int | str) -> int:
    if isinstance(value, bool):
        raise ValueError(f"battery_mah must be one of {BATTERY_MAH_CHOICES}, got {value!r}")
    if isinstance(value, float) and not value.is_integer():
        raise ValueError(f"battery_mah must be one of {BATTERY_MAH_CHOICES}, got {value!r}")
    try:
        batt = int(str(value).strip()) if isinstance(value, str) else int(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(
            f"battery_mah must be one of {BATTERY_MAH_CHOICES}, got {value!r}"
        ) from exc
    if batt not in BATTERY_MAH_CHOICES:
        raise ValueError(f"battery_mah must be one of {BATTERY_MAH_CHOICES}, got {batt}")
    return batt


def build_hardware_config(
    pixhawk: str,
    gps: str,
    battery_mah: int | str,
    session_id: str,
) -> dict[str, Any]:
    """Validate hardware choices and return a JSON-ready session metadata dict."""
    px = str(pixhawk).strip().lower()
    gp = str(gps).strip().lower()
    if px not in HARDWARE_STATUS_CHOICES:
        raise ValueError(f"pixhawk must be one of {HARDWARE_STATUS_CHOICES}, got {pixhawk!r}")
    if gp not in HARDWARE_STATUS_CHOICES:
        raise ValueError(f"gps must be one of {HARDWARE_STATUS_CHOICES}, got {gps!r}")
    batt = _parse_battery_mah(battery_mah)
    return {
        "session_id": session_id,
        "recorded_at": datetime.now().isoformat(timespec="milliseconds"),
        "pixhawk": px,
        "gps": gp,
        "battery_mah": batt,
    }


def resolve_hardware_args(
    pixhawk: str | None,
    gps: str | None,
    battery_mah: int | None,
) -> dict[str, Any] | None:
    """Return None when all flags are omitted; otherwise fill missing flags with defaults."""
    if pixhawk is None and gps is None and battery_mah is None:
        return None
    return {
        "pixhawk": DEFAULT_PIXHAWK if pixhawk is None else pixhawk,
        "gps": DEFAULT_GPS if gps is None else gps,
        "battery_mah": DEFAULT_BATTERY_MAH if battery_mah is None else battery_mah,
    }


def save_hardware_config(
    outdir: str | Path,
    pixhawk: str,
    gps: str,
    battery_mah: int | str,
) -> Path:
    """Write hardware_config.json inside outdir and return the saved file path."""
    target_dir = Path(outdir).resolve()
    target_dir.mkdir(parents=True, exist_ok=True)
    payload = build_hardware_config(pixhawk, gps, battery_mah, session_id=target_dir.name)
    out_path = target_dir / HARDWARE_FILENAME
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return out_path


def load_hardware_config(outdir: str | Path) -> dict[str, Any] | None:
    """Load hardware_config.json from outdir if present, else return None."""
    path = Path(outdir) / HARDWARE_FILENAME
    if not path.is_file():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def _prompt_choice(label: str, choices: tuple[Any, ...], default: Any) -> str:
    allowed = {str(c).lower(): str(c) for c in choices}
    opts = "/".join(str(c) for c in choices)
    while True:
        raw = input(f"{label} [{opts}] (default {default}): ").strip().lower()
        if raw == "":
            return str(default)
        if raw in allowed:
            return allowed[raw]
        print(f"Invalid choice {raw!r}. Choose one of: {opts}")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Write hardware_config.json for a flight log folder")
    ap.add_argument("outdir", nargs="?", default=None, help="Flight session folder path")
    ap.add_argument("--pixhawk", choices=HARDWARE_STATUS_CHOICES, default=None)
    ap.add_argument("--gps", choices=HARDWARE_STATUS_CHOICES, default=None)
    ap.add_argument("--battery", type=int, choices=BATTERY_MAH_CHOICES, default=None)
    args = ap.parse_args(argv)

    outdir = args.outdir
    while not outdir:
        outdir = input("Session folder path: ").strip()

    pixhawk = (
        args.pixhawk
        if args.pixhawk is not None
        else _prompt_choice("Pixhawk status", HARDWARE_STATUS_CHOICES, DEFAULT_PIXHAWK)
    )
    gps = (
        args.gps
        if args.gps is not None
        else _prompt_choice("GPS status", HARDWARE_STATUS_CHOICES, DEFAULT_GPS)
    )
    battery = (
        args.battery
        if args.battery is not None
        else _prompt_choice("Battery (mAh)", BATTERY_MAH_CHOICES, DEFAULT_BATTERY_MAH)
    )

    out_path = save_hardware_config(outdir, pixhawk, gps, battery)
    print(f"[OK] Saved {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
