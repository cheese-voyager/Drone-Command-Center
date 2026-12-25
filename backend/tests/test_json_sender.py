import importlib.util
from pathlib import Path

from app.schemas.telemetry import PixhawkTelemetrySample, TelemetryBatchRequest


def _load_sender():
    path = Path(__file__).resolve().parents[2] / "iot" / "logger" / "json_sender.py"
    spec = importlib.util.spec_from_file_location("json_sender", path)
    mod = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(mod)
    return mod


def test_build_sample_maps_merged_row_and_validates():
    sender = _load_sender()
    row = {
        "timestamp": "2026-12-13T11:49:47.200",
        "elapsed_s": "7.0",
        "armed": "0",
        "flight_mode": "LOITER",
        "HEARTBEAT.system_status": "3",
        "SYS_STATUS.load": "208",
        "SYS_STATUS.drop_rate_comm": "12",
        "SYS_STATUS.errors_comm": "1",
        "POWER_STATUS.Vcc": "5124",
        "POWER_STATUS.Vservo": "5033",
        "MCU_STATUS.MCU_temperature": "3082",
        "MEMINFO.freemem": "65535",
        "SYS_STATUS.battery_remaining": "-1",
        "SYS_STATUS.voltage_battery": "5124",
        "SYS_STATUS.current_battery": "-1",
        "RC_CHANNELS.rssi": "101",
        "GLOBAL_POSITION_INT.lat": "-68924946",
        "GLOBAL_POSITION_INT.lon": "1077653857",
        "GLOBAL_POSITION_INT.alt": "986460",
        "GLOBAL_POSITION_INT.relative_alt": "66",
        "GLOBAL_POSITION_INT.hdg": "31733",
        "GPS_RAW_INT.fix_type": "3",
        "GPS_RAW_INT.satellites_visible": "15",
        "GPS_RAW_INT.eph": "52",
        "GPS_RAW_INT.epv": "40",
        "HOME_POSITION.latitude": "-68924923",
        "HOME_POSITION.longitude": "1077653860",
        "HOME_POSITION.altitude": "986400",
        "VFR_HUD.groundspeed": "0.0041585080325603485",
        "VFR_HUD.airspeed": "0.0",
        "VFR_HUD.climb": "0.01",
        "VFR_HUD.throttle": "0",
        "GLOBAL_POSITION_INT.vx": "0",
        "GLOBAL_POSITION_INT.vy": "1",
        "GLOBAL_POSITION_INT.vz": "2",
        "NAV_CONTROLLER_OUTPUT.wp_dist": "0",
        "WIND.direction": "-180.0",
        "WIND.speed": "1.5",
        "SCALED_PRESSURE.press_abs": "1812.0203857421875",
        "SCALED_PRESSURE.temperature": "3642",
        "ATTITUDE.pitch": "0.011294413357973099",
        "ATTITUDE.roll": "-0.05654684454202652",
        "ATTITUDE.yaw": "-0.74497389793396",
        "VIBRATION.vibration_x": "0.006412483751773834",
        "VIBRATION.vibration_y": "nan",
        "VIBRATION.clipping_0": "0",
        "EKF_STATUS_REPORT.flags": "831",
        "FENCE_STATUS.breach_count": "0",
        "FENCE_STATUS.breach_status": "0",
    }
    for i in range(1, 17):
        row[f"SERVO_OUTPUT_RAW.servo{i}_raw"] = str(1000 + i)
        row[f"RC_CHANNELS.chan{i}_raw"] = str(1500 + i)

    sample = sender.build_sample(row, "testflight_date_13-12-26_11-49")
    validated = PixhawkTelemetrySample.model_validate(sample)

    assert validated.session_id == "testflight_date_13-12-26_11-49"
    assert validated.armed is False
    assert validated.latitude == -6.8924946
    assert validated.battery_voltage_v == 5.124
    assert validated.system_load_pct == 20.8
    assert validated.mcu_temp_c == 30.82
    assert validated.heading_deg == 317.33
    assert validated.vx_ms == 0.0
    assert validated.vy_ms == 0.01
    assert validated.baro_temp_c == 36.42
    assert validated.wind_direction_deg == -180.0
    assert validated.wind_speed_ms == 1.5
    assert validated.vibration_y is None  # nan -> None
    assert validated.servo_outputs == list(range(1001, 1017))
    assert validated.rc_channels == list(range(1501, 1517))

    payload = {"samples": [sample]}
    batch = TelemetryBatchRequest.model_validate(payload)
    assert len(batch.samples) == 1


def test_load_csv_trims_headers_and_preserves_channel_indices(tmp_path):
    sender = _load_sender()
    csv_path = tmp_path / "merged.csv"
    csv_path.write_text(
        "timestamp              , elapsed_s, armed, WIND.direction, WIND.speed, "
        "SERVO_OUTPUT_RAW.servo2_raw, SERVO_OUTPUT_RAW.servo4_raw\n"
        "2026-11-28T09:56:01.000, 1.0, 0, -180.0, 2.5, 1200, 1400\n",
        encoding="utf-8",
    )
    rows = sender.load_csv(csv_path)
    sample = sender.build_sample(rows[0], "spaced_headers")
    validated = PixhawkTelemetrySample.model_validate(sample)

    assert validated.timestamp == "2026-11-28T09:56:01.000"
    assert validated.wind_direction_deg == -180.0
    assert validated.wind_speed_ms == 2.5
    assert validated.servo_outputs == [0, 1200, 0, 1400]
    assert len(sender.default_session_id(tmp_path / ("a" * 200) / "merged.csv")) == 128


def test_real_merged_csv_logs_parse_when_present():
    sender = _load_sender()
    files = sorted(
        (Path(__file__).resolve().parents[2] / "iot" / "logger" / "log_output").glob(
            "*/merged.csv"
        )
    )
    for csv_path in files:
        rows = sender.load_csv(csv_path)
        assert rows
        sid = sender.default_session_id(csv_path)
        for row in (rows[0], rows[-1]):
            validated = PixhawkTelemetrySample.model_validate(sender.build_sample(row, sid))
            assert validated.latitude is not None
            assert validated.longitude is not None
