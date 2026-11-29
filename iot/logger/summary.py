"""summary.py - Ringkasan telemetri penerbangan & statistik pesan (summary.csv + flight_summary.json)."""

import csv
import json
import math
import os
from collections import defaultdict
from datetime import datetime


def _haversine_m(lat1, lon1, lat2, lon2):
    """Hitung jarak permukaan bumi (meter) antara dua koordinat derajat."""
    r = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))


class _Stat:
    """Akumulator min / max / avg sederhana."""

    def __init__(self, decimals=2):
        self.decimals = decimals
        self.count = 0
        self.total = 0.0
        self.min_val = None
        self.max_val = None
        self.first_val = None
        self.last_val = None

    def add(self, val):
        v = float(val)
        if self.count == 0:
            self.first_val = v
            self.min_val = v
            self.max_val = v
        else:
            if v < self.min_val:
                self.min_val = v
            if v > self.max_val:
                self.max_val = v
        self.last_val = v
        self.total += v
        self.count += 1

    def _r(self, val):
        return round(val, self.decimals) if val is not None else None

    def to_dict(self, include_endpoints=False):
        if self.count == 0:
            return None
        d = {
            "min": self._r(self.min_val),
            "max": self._r(self.max_val),
            "avg": self._r(self.total / self.count),
            "samples": self.count,
        }
        if include_endpoints:
            d["start"] = self._r(self.first_val)
            d["end"] = self._r(self.last_val)
        return d


class SummaryTracker:
    """Mengumpulkan statistik pesan, telemetri penerbangan, dan misi/dropper selama sesi."""

    def __init__(self, start_time=None):
        self.start_time = start_time or datetime.now().isoformat(timespec="milliseconds")
        self.end_time = None

        # Message breakdown
        self.counts = defaultdict(int)
        self.bytes_by_type = defaultdict(int)
        self.first_seen = {}
        self.last_seen = {}
        self.total_messages = 0
        self.total_bytes = 0
        self.bad_data_count = 0

        # Flight state
        self.armed = False
        self.armed_start_elapsed = None
        self.armed_duration_s = 0.0
        self.flight_modes = []

        # Speed & Altitude
        self.speed_all = _Stat(decimals=2)
        self.speed_moving = _Stat(decimals=2)
        self.airspeed = _Stat(decimals=2)
        self.alt_rel = _Stat(decimals=2)

        # Position & Distance
        self.home_pos = None
        self.prev_pos = None
        self.current_pos = None  # (lat, lon, alt_m)
        self.total_distance_m = 0.0
        self.dist_from_home = _Stat(decimals=2)

        # Battery
        self.batt_voltage = _Stat(decimals=2)
        self.batt_current = _Stat(decimals=2)
        self.batt_percent = _Stat(decimals=1)
        self.mah_consumed = None

        # Signal
        self.radio_rssi = _Stat(decimals=1)
        self.radio_remrssi = _Stat(decimals=1)
        self.radio_rxerrors = 0
        self.rc_rssi = _Stat(decimals=1)

        # Mission & Dropper
        self.mission_total_waypoints = None
        self.last_mission_seq = None
        self.waypoints_reached = []
        self.drop_command_events = []
        self.servo_switch_events = []
        self._last_aux_pwm = {}

    def record_bad_data(self):
        self.bad_data_count += 1

    def update(self, msg, host_iso, elapsed, target_system):
        t = msg.get_type()
        self.counts[t] += 1
        self.total_messages += 1
        if t not in self.first_seen:
            self.first_seen[t] = host_iso
        self.last_seen[t] = host_iso

        try:
            pkt_len = len(msg.get_msgbuf())
        except Exception:
            pkt_len = 0
        self.bytes_by_type[t] += pkt_len
        self.total_bytes += pkt_len

        src_sys = msg.get_srcSystem()

        if t == "HEARTBEAT" and src_sys == target_system and msg.type != 6:  # != MAV_TYPE_GCS
            is_armed = bool(msg.base_mode & 128)  # MAV_MODE_FLAG_SAFETY_ARMED
            if is_armed and not self.armed:
                self.armed_start_elapsed = elapsed
            elif not is_armed and self.armed and self.armed_start_elapsed is not None:
                self.armed_duration_s += max(0.0, elapsed - self.armed_start_elapsed)
                self.armed_start_elapsed = None
            self.armed = is_armed

        elif t == "VFR_HUD" and src_sys == target_system:
            gs = float(getattr(msg, "groundspeed", 0.0))
            self.speed_all.add(gs)
            if gs >= 0.3:
                self.speed_moving.add(gs)
            self.airspeed.add(float(getattr(msg, "airspeed", 0.0)))

        elif t == "HOME_POSITION":
            if msg.latitude != 0 or msg.longitude != 0:
                self.home_pos = (msg.latitude / 1e7, msg.longitude / 1e7)

        elif t == "GLOBAL_POSITION_INT" and src_sys == target_system:
            alt_m = msg.relative_alt / 1000.0
            self.alt_rel.add(alt_m)
            if msg.lat != 0 or msg.lon != 0:
                lat, lon = msg.lat / 1e7, msg.lon / 1e7
                self.current_pos = (lat, lon, round(alt_m, 2))
                if self.home_pos is None:
                    self.home_pos = (lat, lon)
                d_home = _haversine_m(self.home_pos[0], self.home_pos[1], lat, lon)
                self.dist_from_home.add(d_home)
                if self.prev_pos is not None:
                    step = _haversine_m(self.prev_pos[0], self.prev_pos[1], lat, lon)
                    if 0.5 <= step < 500.0:
                        self.total_distance_m += step
                        self.prev_pos = (lat, lon)
                else:
                    self.prev_pos = (lat, lon)

        elif t == "SYS_STATUS" and src_sys == target_system:
            if 0 < msg.voltage_battery < 65535:
                self.batt_voltage.add(msg.voltage_battery / 1000.0)
            if msg.current_battery >= 0:
                self.batt_current.add(msg.current_battery / 100.0)
            if 0 <= msg.battery_remaining <= 100:
                self.batt_percent.add(msg.battery_remaining)

        elif t == "BATTERY_STATUS" and src_sys == target_system:
            if getattr(msg, "current_consumed", -1) >= 0:
                self.mah_consumed = int(msg.current_consumed)

        elif t == "RADIO_STATUS":
            if getattr(msg, "rssi", 255) < 255:
                self.radio_rssi.add(msg.rssi)
            if getattr(msg, "remrssi", 255) < 255:
                self.radio_remrssi.add(msg.remrssi)
            self.radio_rxerrors = max(self.radio_rxerrors, int(getattr(msg, "rxerrors", 0)))

        elif t == "RC_CHANNELS" and src_sys == target_system:
            if 0 <= getattr(msg, "rssi", 255) < 255:
                self.rc_rssi.add(msg.rssi)

        elif t == "MISSION_COUNT":
            self.mission_total_waypoints = int(msg.count)

        elif t == "MISSION_CURRENT":
            self.last_mission_seq = int(msg.seq)

        elif t == "MISSION_ITEM_REACHED":
            self.waypoints_reached.append(int(msg.seq))

        elif t == "COMMAND_LONG" and getattr(msg, "command", 0) in (183, 211):
            # 183 = MAV_CMD_DO_SET_SERVO, 211 = MAV_CMD_DO_GRIPPER
            self.drop_command_events.append({
                "timestamp": host_iso,
                "elapsed_s": elapsed,
                "command": "DO_SET_SERVO" if msg.command == 183 else "DO_GRIPPER",
                "param1": msg.param1,
                "param2": msg.param2,
                "position": self._pos_dict(),
            })

        elif t == "SERVO_OUTPUT_RAW" and src_sys == target_system:
            for ch in (5, 6, 7, 8):
                pwm = int(getattr(msg, f"servo{ch}_raw", 0))
                if pwm <= 0:
                    continue
                prev = self._last_aux_pwm.get(ch)
                if prev is not None and abs(pwm - prev) >= 200:
                    self.servo_switch_events.append({
                        "timestamp": host_iso,
                        "elapsed_s": elapsed,
                        "channel": f"servo{ch}_raw",
                        "from_pwm": prev,
                        "to_pwm": pwm,
                        "position": self._pos_dict(),
                    })
                self._last_aux_pwm[ch] = pwm

    def record_flight_mode(self, mode_name):
        if mode_name and (not self.flight_modes or self.flight_modes[-1] != mode_name):
            self.flight_modes.append(mode_name)

    def _pos_dict(self):
        if self.current_pos is None:
            return None
        return {
            "lat": self.current_pos[0],
            "lon": self.current_pos[1],
            "alt_rel_m": self.current_pos[2],
        }

    def finalize(self, total_time, end_elapsed=None):
        self.end_time = datetime.now().isoformat(timespec="milliseconds")
        if self.armed and self.armed_start_elapsed is not None:
            end_el = end_elapsed if end_elapsed is not None else total_time
            self.armed_duration_s += max(0.0, end_el - self.armed_start_elapsed)
            self.armed_start_elapsed = None

    def build_report(self, total_time):
        total_time = max(total_time, 1e-6)
        rows = sorted(self.counts.items(), key=lambda x: -x[1])
        total_rx = self.total_messages + self.bad_data_count
        bad_pct = round((self.bad_data_count / total_rx) * 100.0, 2) if total_rx > 0 else 0.0

        speed_dict = self.speed_all.to_dict()
        if speed_dict is not None:
            moving = self.speed_moving.to_dict()
            speed_dict["moving_min"] = moving["min"] if moving else None

        return {
            "session": {
                "start_time": self.start_time,
                "end_time": self.end_time,
                "duration_s": round(total_time, 2),
                "armed_duration_s": round(self.armed_duration_s, 2),
                "flight_modes": self.flight_modes,
                "total_messages": self.total_messages,
                "unique_message_types": len(rows),
                "bad_data_count": self.bad_data_count,
                "bad_data_pct": bad_pct,
                "total_bytes": self.total_bytes,
                "avg_bytes_per_sec": round(self.total_bytes / total_time, 2),
            },
            "flight_telemetry": {
                "speed_ms": speed_dict,
                "airspeed_ms": self.airspeed.to_dict(),
                "altitude_rel_m": self.alt_rel.to_dict(),
                "distance_m": {
                    "total_traveled": round(self.total_distance_m, 2),
                    "from_home": self.dist_from_home.to_dict(include_endpoints=True),
                },
                "battery": {
                    "voltage_v": self.batt_voltage.to_dict(include_endpoints=True),
                    "current_a": self.batt_current.to_dict(),
                    "remaining_pct": self.batt_percent.to_dict(include_endpoints=True),
                    "mah_consumed": self.mah_consumed,
                },
                "signal": {
                    "radio_rssi": self.radio_rssi.to_dict(),
                    "radio_remrssi": self.radio_remrssi.to_dict(),
                    "radio_rxerrors": self.radio_rxerrors if self.radio_rssi.count > 0 else None,
                    "rc_rssi": self.rc_rssi.to_dict(),
                },
            },
            "mission_and_dropper": {
                "mission_total_waypoints": self.mission_total_waypoints,
                "last_mission_seq": self.last_mission_seq,
                "waypoints_reached": self.waypoints_reached,
                "unique_waypoints_reached_count": len(set(self.waypoints_reached)),
                "drop_command_events": self.drop_command_events,
                "servo_switch_events": self.servo_switch_events,
            },
            "messages": [
                {
                    "message_type": name,
                    "count": c,
                    "avg_hz": round(c / total_time, 2),
                    "total_bytes": self.bytes_by_type[name],
                    "first_seen": self.first_seen.get(name),
                    "last_seen": self.last_seen.get(name),
                }
                for name, c in rows
            ],
        }


def write_summary(outdir, counts, total_time, total, tracker=None):
    """Tulis summary.csv dan flight_summary.json ke folder output."""
    total_time = max(total_time, 1e-6)
    rows = sorted(counts.items(), key=lambda x: -x[1])

    if tracker is not None:
        tracker.finalize(total_time)
        report = tracker.build_report(total_time)
        msg_rows = report["messages"]
        with open(os.path.join(outdir, "summary.csv"), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["message_type", "count", "avg_hz", "total_bytes", "first_seen", "last_seen"])
            for m in msg_rows:
                w.writerow([
                    m["message_type"], m["count"], m["avg_hz"],
                    m["total_bytes"], m["first_seen"], m["last_seen"],
                ])

        with open(os.path.join(outdir, "flight_summary.json"), "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)
    else:
        with open(os.path.join(outdir, "summary.csv"), "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["message_type", "count", "avg_hz"])
            for name, c in rows:
                w.writerow([name, c, round(c / total_time, 2)])

    print(f"\n\n[DONE] {total} pesan, {len(rows)} tipe, {total_time:.1f} detik")
    print(f"{'TIPE PESAN':32s} {'JUMLAH':>8s} {'Hz':>7s}")
    for name, c in rows:
        print(f"{name:32s} {c:8d} {c / total_time:7.2f}")
    print(f"\nHasil tersimpan di folder: {outdir}")
