"""json_sender.py - Read merged.csv flight logs and POST normalized telemetry to the backend.

Usage:
    python json_sender.py log_output/testflight_date_13-12-26_11-49/merged.csv
    python json_sender.py merged.csv --host 192.168.1.100 --port 8000
    python json_sender.py merged.csv --interval 1.0 --session-id my_session
    python json_sender.py merged.csv --batch

Sends one {"samples": [sample]} per row (replay) or chunked batches (--batch).
"""

import argparse
import csv
import json
import math
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

# (target_field, csv_column, multiplier, kind)
# kind: "float" | "int" | "str" | "bool"
FIELD_MAP = [
    ("flight_mode", "flight_mode", 1, "str"),
    ("system_status", "HEARTBEAT.system_status", 1, "int"),
    ("system_load_pct", "SYS_STATUS.load", 0.1, "float"),
    ("drop_rate_comm", "SYS_STATUS.drop_rate_comm", 1, "float"),
    ("errors_comm", "SYS_STATUS.errors_comm", 1, "int"),
    ("vcc_v", "POWER_STATUS.Vcc", 0.001, "float"),
    ("vservo_v", "POWER_STATUS.Vservo", 0.001, "float"),
    ("mcu_temp_c", "MCU_STATUS.MCU_temperature", 0.01, "float"),
    ("freemem_bytes", "MEMINFO.freemem", 1, "int"),
    ("battery_percentage", "SYS_STATUS.battery_remaining", 1, "float"),
    ("battery_voltage_v", "SYS_STATUS.voltage_battery", 0.001, "float"),
    ("battery_current_a", "SYS_STATUS.current_battery", 0.01, "float"),
    ("battery_mah_consumed", "BATTERY_STATUS.current_consumed", 1, "float"),
    ("radio_rssi", "RADIO_STATUS.rssi", 1, "int"),
    ("radio_remrssi", "RADIO_STATUS.remrssi", 1, "int"),
    ("radio_rxerrors", "RADIO_STATUS.rxerrors", 1, "int"),
    ("radio_noise", "RADIO_STATUS.noise", 1, "int"),
    ("radio_remnoise", "RADIO_STATUS.remnoise", 1, "int"),
    ("rc_rssi", "RC_CHANNELS.rssi", 1, "int"),
    ("latitude", "GLOBAL_POSITION_INT.lat", 1e-7, "float"),
    ("longitude", "GLOBAL_POSITION_INT.lon", 1e-7, "float"),
    ("altitude_msl_m", "GLOBAL_POSITION_INT.alt", 0.001, "float"),
    ("altitude_relative_m", "GLOBAL_POSITION_INT.relative_alt", 0.001, "float"),
    ("heading_deg", "GLOBAL_POSITION_INT.hdg", 0.01, "float"),
    ("gps_fix_type", "GPS_RAW_INT.fix_type", 1, "int"),
    ("satellites_visible", "GPS_RAW_INT.satellites_visible", 1, "int"),
    ("gps_hdop_m", "GPS_RAW_INT.eph", 0.01, "float"),
    ("gps_vdop_m", "GPS_RAW_INT.epv", 0.01, "float"),
    ("home_latitude", "HOME_POSITION.latitude", 1e-7, "float"),
    ("home_longitude", "HOME_POSITION.longitude", 1e-7, "float"),
    ("home_altitude_m", "HOME_POSITION.altitude", 0.001, "float"),
    ("groundspeed_ms", "VFR_HUD.groundspeed", 1, "float"),
    ("airspeed_ms", "VFR_HUD.airspeed", 1, "float"),
    ("climb_rate_ms", "VFR_HUD.climb", 1, "float"),
    ("throttle_pct", "VFR_HUD.throttle", 1, "float"),
    ("vx_ms", "GLOBAL_POSITION_INT.vx", 0.01, "float"),
    ("vy_ms", "GLOBAL_POSITION_INT.vy", 0.01, "float"),
    ("vz_ms", "GLOBAL_POSITION_INT.vz", 0.01, "float"),
    ("wp_dist_m", "NAV_CONTROLLER_OUTPUT.wp_dist", 1, "float"),
    ("wind_direction_deg", "WIND.direction", 1, "float"),
    ("wind_speed_ms", "WIND.speed", 1, "float"),
    ("press_abs_hpa", "SCALED_PRESSURE.press_abs", 1, "float"),
    ("baro_temp_c", "SCALED_PRESSURE.temperature", 0.01, "float"),
    ("pitch_rad", "ATTITUDE.pitch", 1, "float"),
    ("roll_rad", "ATTITUDE.roll", 1, "float"),
    ("yaw_rad", "ATTITUDE.yaw", 1, "float"),
    ("pitchspeed_rads", "ATTITUDE.pitchspeed", 1, "float"),
    ("rollspeed_rads", "ATTITUDE.rollspeed", 1, "float"),
    ("yawspeed_rads", "ATTITUDE.yawspeed", 1, "float"),
    ("vibration_x", "VIBRATION.vibration_x", 1, "float"),
    ("vibration_y", "VIBRATION.vibration_y", 1, "float"),
    ("vibration_z", "VIBRATION.vibration_z", 1, "float"),
    ("clipping_0", "VIBRATION.clipping_0", 1, "int"),
    ("clipping_1", "VIBRATION.clipping_1", 1, "int"),
    ("clipping_2", "VIBRATION.clipping_2", 1, "int"),
    ("ekf_flags", "EKF_STATUS_REPORT.flags", 1, "int"),
    ("mission_seq", "MISSION_CURRENT.seq", 1, "int"),
    ("fence_breach_count", "FENCE_STATUS.breach_count", 1, "int"),
    ("fence_breach_status", "FENCE_STATUS.breach_status", 1, "int"),
    ("statustext", "STATUSTEXT.text", 1, "str"),
]


def _clean(raw):
    if raw is None:
        return None
    if isinstance(raw, str):
        raw = raw.strip()
        if raw == "" or raw.lower() in {"nan", "inf", "+inf", "-inf"}:
            return None
    return raw


def _to_number(raw, kind, mul):
    raw = _clean(raw)
    if raw is None:
        return None
    try:
        num = float(raw)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num):
        return None
    num = num * mul
    if kind == "int":
        return int(num)
    return round(num, 9)


def _to_bool(raw):
    raw = _clean(raw)
    if raw is None:
        return False
    if isinstance(raw, str) and raw.lower() in {"true", "1", "1.0", "yes"}:
        return True
    if isinstance(raw, str) and raw.lower() in {"false", "0", "0.0", "no"}:
        return False
    try:
        return bool(int(float(raw)))
    except (TypeError, ValueError):
        return str(raw).lower() == "true"


def _to_text(raw):
    raw = _clean(raw)
    if raw is None:
        return None
    return str(raw)


def _collect_list(row, prefix, limit=16):
    values = []
    last_present = 0
    for i in range(1, limit + 1):
        num = _to_number(row.get(f"{prefix}{i}_raw"), "int", 1)
        if num is None:
            values.append(0)
        else:
            values.append(num)
            last_present = i
    return values[:last_present] or None


def default_session_id(input_path):
    p = Path(input_path)
    name = p.parent.name or p.stem
    name = re.sub(r"[^A-Za-z0-9_.-]+", "_", name).strip("_")[:128]
    return name or "session"


def build_sample(csv_row, session_id):
    """Convert one merged.csv row into a normalized PixhawkTelemetrySample dict."""
    sample = {
        "session_id": session_id,
        "timestamp": _to_text(csv_row.get("timestamp")),
        "elapsed_s": _to_number(csv_row.get("elapsed_s"), "float", 1),
        "armed": _to_bool(csv_row.get("armed")),
    }
    for target, column, mul, kind in FIELD_MAP:
        raw = csv_row.get(column)
        if kind == "str":
            sample[target] = _to_text(raw)
        else:
            sample[target] = _to_number(raw, kind, mul)
    sample["servo_outputs"] = _collect_list(csv_row, "SERVO_OUTPUT_RAW.servo")
    sample["rc_channels"] = _collect_list(csv_row, "RC_CHANNELS.chan")
    return sample


def load_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames:
            reader.fieldnames = [name.strip() for name in reader.fieldnames]
        return list(reader)


def send_json(url, payload, timeout=5):
    """POST JSON. Returns (ok, status_or_error)."""
    body = json.dumps(payload, allow_nan=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return True, resp.status
    except urllib.error.HTTPError as e:
        detail = ""
        try:
            detail = e.read().decode("utf-8", errors="replace")[:300]
        except Exception:
            detail = ""
        msg = f"HTTP {e.code}"
        if detail:
            msg += f": {detail}"
        return False, msg
    except Exception as e:
        return False, str(e)


def parse_args():
    ap = argparse.ArgumentParser(description="Send normalized merged.csv telemetry to the backend")
    ap.add_argument("input", help="Path to merged.csv / merged_resampled.csv")
    ap.add_argument("--host", default="127.0.0.1", help="Backend host (default 127.0.0.1)")
    ap.add_argument("--port", type=int, default=8000, help="Backend port (default 8000)")
    ap.add_argument(
        "--endpoint", default="/api/telemetry", help="Endpoint (default /api/telemetry)"
    )
    ap.add_argument(
        "--session-id", default=None, help="Session id (default: input folder name)"
    )
    ap.add_argument("--interval", type=float, default=1.0, help="Replay interval in seconds")
    ap.add_argument(
        "--batch", action="store_true", help="Send in batches instead of per-row replay"
    )
    ap.add_argument("--dry-run", action="store_true", help="Print sample JSON without sending")
    return ap.parse_args()


def main():
    args = parse_args()
    rows = load_csv(args.input)
    if not rows:
        sys.exit("[ERROR] CSV is empty.")

    session_id = args.session_id or default_session_id(args.input)
    endpoint = "/" + args.endpoint.lstrip("/")
    url = f"http://{args.host}:{args.port}{endpoint}"
    samples = [build_sample(row, session_id) for row in rows]

    print(f"[INFO] {len(samples)} rows from {args.input}")
    print(f"[INFO] session_id={session_id}")
    print(f"[INFO] Target: {url}")

    if args.batch:
        if args.dry_run:
            print(json.dumps({"samples": samples[:3]}, indent=2, ensure_ascii=False))
            if len(samples) > 3:
                print(f"... ({len(samples) - 3} more samples)")
            return
        for start in range(0, len(samples), 5000):
            chunk = samples[start:start + 5000]
            ok, status = send_json(url, {"samples": chunk}, timeout=30)
            if not ok:
                sys.exit(f"[ERROR] Batch {start}-{start + len(chunk)} failed: {status}")
            print(f"[OK] Sent {start + len(chunk)}/{len(samples)} (HTTP {status})")
        return

    for i, sample in enumerate(samples):
        payload = {"samples": [sample]}
        if args.dry_run:
            print(json.dumps(payload, indent=2, ensure_ascii=False))
            if i >= 2:
                print(f"... ({len(samples) - 3} more samples)")
                return
            continue
        ok, status = send_json(url, payload)
        ts = sample.get("timestamp") or "?"
        if ok:
            print(
                f"\r[SEND] {i + 1}/{len(samples)} | {ts} | "
                f"batt={sample.get('battery_percentage')}% "
                f"spd={sample.get('groundspeed_ms')}m/s "
                f"alt={sample.get('altitude_relative_m')}m",
                end="",
                flush=True,
            )
        else:
            print(f"\n[ERROR] row {i}: {status}")
        if args.interval > 0 and i + 1 < len(samples):
            time.sleep(args.interval)
    print(f"\n[DONE] {len(samples)} samples sent.")


if __name__ == "__main__":
    main()
