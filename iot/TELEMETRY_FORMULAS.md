# Telemetry & Derived Data Formulas

This document specifies every derived and non-Pixhawk metric required by `iot/logger/Data_need.txt` and assessed in `iot/logger/DATA_NEED_LOG_ASSESSMENT.csv`. It separates formulas already implemented in the backend from planned formulas finalized for upcoming stages.

## 1. Implementation Status Overview

| Group | Metrics | Status | Backend Location |
|---|---|---|---|
| **Speed** | Average, Peak, Lowest moving speed | Implemented | `backend/app/services/telemetry_processor.py` |
| **Signal & Home** | Telemetry radio dBm + status, RC RSSI % + status, Drone-to-home distance, GPS track distance | Implemented | `backend/app/services/telemetry_processor.py` |
| **Battery** | Pixhawk `%` drain fallback implemented; manual `mAh` + `elapsed_s` integration planned | Partial (Planned upgrade) | `telemetry_processor.py`, `battery_service.py` |
| **Mission Distance** | Total target, Covered, Remaining, Target achieved (with RTL freeze) | Planned | — |
| **Dropper / Seed-Bomb** | Carried, Dropped, Remaining, Drop GPS coordinate, Time history in MongoDB | Planned (legacy local JSON exists) | `seed_service.py`, `drop_service.py` |
| **IMU** | Attitude degrees, vibration magnitude + status, clipping total, EKF health flag | Planned | — |
| **Camera & Mapping** | ESP32-CAM live feed, stream FPS, map basemap rendering | Deferred | — |

---

## 2. Implemented Formulas (Pixhawk-Only)

Computed in `backend/app/services/telemetry_processor.py` from normalized samples received via `POST /api/telemetry`.

### 2.1 Sentinel Sanitization
Before calculations run, invalid Pixhawk sentinel values are converted to `null`:
- `battery_percentage < 0` (e.g., `-1`) -> `null`
- `battery_voltage_v <= 0` -> `null`
- `battery_current_a < 0` (e.g., `-0.01`) -> `null`
- `radio_rssi` or `rc_rssi` outside `0..254` (including MAVLink `255` = unavailable) -> `null`
- `latitude == 0` and `longitude == 0` (no GPS fix) or non-finite coordinates -> `null`

### 2.2 Speed
- **Real-time speed:** `VFR_HUD.groundspeed` (m/s).
- **`average_speed_ms`:** Arithmetic mean of valid (`>= 0`) `groundspeed_ms` samples while `armed == true`. Falls back to the mean of all valid samples if the drone was never armed during the session.
- **`peak_speed_ms`:** Maximum valid `groundspeed_ms` observed in the session.
- **`lowest_moving_speed_ms`:** Minimum valid `groundspeed_ms` strictly above the configured moving threshold (`TELEMETRY_MOVING_SPEED_THRESHOLD_MS`, default `0.3 m/s`) while `armed == true`.

### 2.3 Signal & Drone-to-Home Distance
Telemetry radio (`RADIO_STATUS`) and RC receiver (`RC_CHANNELS.rssi`) links are kept strictly separate.

- **SiK telemetry radio dBm (`radio_rssi_dbm`):**
  ```text
  radio_rssi_dbm = round(radio_rssi / 1.9 - 127.0, 1)   # for 0 <= radio_rssi <= 254; else null
  ```
- **Telemetry radio status (`radio_signal_status`):**
  - `dbm == null` -> `"unknown"`
  - `dbm >= -70.0` (`RADIO_RSSI_STRONG_DBM`) -> `"strong"`
  - `dbm >= -85.0` (`RADIO_RSSI_MEDIUM_DBM`) -> `"medium"`
  - `dbm >= -100.0` (`RADIO_RSSI_WEAK_DBM`) -> `"weak"`
  - `dbm < -100.0` -> `"none"`
- **RC link percentage & status (`rc_rssi_pct`, `rc_signal_status`):**
  ```text
  rc_rssi_pct = round(min(rc_rssi / 254.0 * 100.0, 100.0), 1)   # for 0 <= rc_rssi <= 254; else null
  ```
  - `null` -> `"unknown"`, `0%` -> `"none"`, `>= 70%` -> `"strong"`, `>= 40%` -> `"medium"`, `> 0%` -> `"weak"`.
- **Home preservation (`home_latitude`, `home_longitude`):** Stores the first valid `HOME_POSITION` received in the session and preserves it across flight-controller reboots.
- **Distance from GCS / Home (`distance_from_home_m`):** Horizontal WGS84 Haversine distance (Earth radius `6,371,000 m`) between current `(latitude, longitude)` and preserved `(home_latitude, home_longitude)`.
- **GPS path distance (`distance_traveled_m`):** Cumulative Haversine distance between consecutive valid GPS positions. Note: this is raw GPS track length, not mission route progress.

### 2.4 Battery Prediction (Pixhawk-Only Fallback)
When no manual battery capacity is configured, remaining flight time is estimated from the flight controller's `battery_percentage` drain rate:
```text
batt_used = first_batt_pct - current_batt_pct
dt = current_elapsed_s - first_batt_elapsed_s
# Computed only when batt_used > 0 and dt >= 10.0 seconds:
battery_estimated_minutes_left = round((current_batt_pct / (batt_used / dt)) / 60.0, 1)
```
If `elapsed_s` decreases (for example, after an FC reboot), the baseline `(first_batt_pct, first_batt_elapsed_s)` resets to the new sample. Returns `null` when unavailable or when drain is zero.

---

## 3. Planned Formulas (Non-Pixhawk & Extended Telemetry)

The formulas below are agreed upon for the next implementation phase.

### 3.1 Mission Distance
**Waypoint input strategy:**
1. **Phase 1:** Upload planned mission waypoints to the backend via API (JSON or Mission Planner `.waypoints` file). Works for both live flights and `merged.csv` log replays.
2. **Phase 2:** Add automatic live waypoint fetching from Pixhawk over MAVLink (`MISSION_REQUEST_LIST`).

**Formulas:**
Given ordered mission waypoints `wp[0], wp[1], ..., wp[N-1]` (excluding non-navigational commands):
- **Segment length:** `seg_m(i) = haversine_m(wp[i], wp[i + 1])`.
- **`total_distance_target_m`:**
  ```text
  total_distance_target_m = sum(seg_m(i) for i in 0 .. N-2)
  ```
- **`distance_not_covered_m` (live):** Uses Pixhawk `MISSION_CURRENT.seq` (active target waypoint index `k`) and `NAV_CONTROLLER_OUTPUT.wp_dist` (distance to active waypoint `wp[k]`):
  ```text
  distance_not_covered_m = wp_dist + sum(seg_m(i) for i in k .. N-2)
  ```
- **`distance_covered_m` (live):**
  ```text
  distance_covered_m = clamp(total_distance_target_m - distance_not_covered_m, 0.0, total_distance_target_m)
  ```
- **`total_distance_achieved_m` & completion freeze rule:**
  - While the mission is active, `mission_status = "in_progress"`.
  - When the drone reaches the final waypoint (`k == N - 1` and arrival threshold met), freeze `total_distance_achieved_m = distance_covered_m`, freeze `distance_not_covered_m`, and set `mission_status = "completed"`.
  - If the drone switches to `RTL` or `LAND`, or disarms before finishing the final waypoint (e.g., low battery or empty seed hopper), freeze `total_distance_achieved_m = distance_covered_m` and `distance_not_covered_m` at that moment, and set `mission_status = "aborted_rtl"` (or `"aborted"`). Freezing prevents `wp_dist` changes during the flight back to Home from corrupting mission totals.

### 3.2 Unified Battery Spec & Prediction
Combines manual battery configuration (`capacity_mah`, `min_safe_percent = 20.0`) with live/replayed telemetry samples:

- **`used_mah`:** Integrated from `battery_current_a` over consecutive sample time deltas `dt = current_elapsed_s - prev_elapsed_s` (skipping negative or reboot-reset deltas):
  ```text
  used_mah += max(0.0, battery_current_a * dt / 3.6)   # 1 mAh = 3.6 A*s
  ```
  Using sample `elapsed_s` instead of server wall-clock time ensures identical results for 1 Hz live streaming and fast batch CSV replay.
- **`remaining_mah` & `remaining_percent`:**
  ```text
  remaining_mah = max(0.0, capacity_mah - used_mah)
  remaining_percent = (remaining_mah / capacity_mah) * 100.0
  low = remaining_percent < 20.0
  ```
- **`estimated_minutes_left` (countdown to `0%`, labeled as an estimate):**
  1. **Primary (when manual `capacity_mah > 0` and rolling `avg_current > 0.5 A`):**
     ```text
     estimated_minutes_left = round((remaining_mah / 1000.0) / avg_current * 60.0, 1)
     ```
  2. **Fallback (when `capacity_mah` or valid current is unavailable):** Use the Pixhawk `battery_percentage` drain-rate formula in Section 2.4.

### 3.3 Dropper / Seed-Bomb Tracking
Drop events triggered by the backend or reported by ESP32 over MQTT are persisted in MongoDB `flight_events` (e.g., `event_type = "seed_drop"`) associated with the active `session_id`:

- **`carried`:** Manual starting seed-bomb count configured for the session (`loaded`).
- **`dropped`:** Cumulative sum of drop amounts (`seeds_per_drop`, default `1`) recorded in the session.
- **`remaining`:**
  ```text
  remaining = max(0, carried - dropped)
  ```
- **Drop event record (time & coordinate history):**
  - Stored fields: `session_id`, `timestamp`, `amount`, `latitude`, `longitude`, `gps_valid`, `source` (backend / ESP32 / manual).
  - **Edge-case policy:** Always record the drop event even if `remaining == 0` or if GPS has no valid fix. When GPS fix is absent, store `latitude = null`, `longitude = null`, and `gps_valid = false`.

### 3.4 IMU Derived Health Metrics
Computed from `ATTITUDE`, `VIBRATION`, and `EKF_STATUS_REPORT`:

- **Attitude in degrees:**
  ```text
  roll_deg  = degrees(roll_rad)
  pitch_deg = degrees(pitch_rad)
  yaw_deg   = degrees(yaw_rad) % 360.0
  ```
- **Vibration magnitude & health status (ArduPilot thresholds):**
  ```text
  vibration_mag = sqrt(vibration_x^2 + vibration_y^2 + vibration_z^2)
  ```
  - `vibration_mag < 30.0 m/s^2` -> `"good"`
  - `30.0 <= vibration_mag <= 60.0 m/s^2` -> `"warning"`
  - `vibration_mag > 60.0 m/s^2` -> `"critical"`
- **Accelerometer clipping total:**
  ```text
  clipping_total = (clipping_0 or 0) + (clipping_1 or 0) + (clipping_2 or 0)
  ```
- **EKF health flag (`ekf_healthy`):** Boolean derived from `EKF_STATUS_REPORT.flags` verifying core ArduPilot attitude, horizontal/vertical velocity, and position estimate bits are set without constant-position fault flags.

---

## 4. Deferred Items (Out of Current Scope)
- **ESP32-CAM live feed:** Separate HTTP/MJPEG/RTSP video stream (not MAVLink telemetry).
- **Camera FPS:** Measured in the ESP32-CAM or receiving stream consumer when camera integration is built.
- **Map basemap rendering:** Handled in the web/mobile frontend using GPS track and drop coordinates from the backend.

---

## 5. Related Files
- Requirements checklist: `iot/logger/Data_need.txt`
- Flight log feasibility audit: `iot/logger/DATA_NEED_LOG_ASSESSMENT.csv`
- Normalized logger sender: `iot/logger/json_sender.py`
- Backend derived telemetry processor: `backend/app/services/telemetry_processor.py`
- Legacy battery & seed services: `backend/app/services/battery_service.py`, `backend/app/services/seed_service.py`, `backend/app/services/drop_service.py`
- System architecture: `docs/architecture.md`
