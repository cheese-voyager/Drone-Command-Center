# Data Requirements vs. Test-Flight Log Assessment

**Requirements:** `Data_need.txt`  
**Reviewed flight:** `log_output/testflight_date_28-11-26_09-56`  
**Review workbook:** `log_output/testflight_log_review.xlsx`

## What was inspected

The flight folder contains `merged.csv`, `summary.csv`, and `flight.tlog`; its `by_message` directory is empty. `merged.csv` has 1,656 rows, with elapsed times from 6 to 1,661 seconds, and contains GPS position, speed, battery, servo-output, and IMU-related fields. `summary.csv` contains message counts/rates, not flight metrics.

The review workbook says it analyzed an archived copy with per-message CSVs and reports that the archived `flight.tlog` was **0 bytes**. Do not assume the raw tlog can provide additional data without checking the actual file. The workbook identifies the reviewed flight as ArduCopter 4.5.7 with an `fmuv2` board banner. This is an older flight and should not be treated as representative of the current Pixhawk 6C Mini setup.

## Assessment by current requirement

| Requirement | Gathered in this flight? | Can be processed/provided? | Assessment and requirements |
|---|---|---|---|
| Battery percentage | Yes | Yes, with caveat | Battery remaining telemetry is recorded; the review reports 95–99%. This is the flight controller's estimate, not verified physical state-of-charge. |
| Battery Ampere (current) | Yes | Yes, after validation | Current telemetry is recorded. The review reports roughly 12–16 A during hovers. Validate sensor calibration/scaling and convert MAVLink units correctly. |
| Battery Voltage | Yes | Yes, after validation | Voltage telemetry is recorded. The review reports about 6.6 V at rest and a low of 4.43 V under load. Verify the pack and voltage-sensor scaling before relying on absolute values. |
| Battery size/spec (example: mAh) | No | Yes, as a manual/configured value | The workbook reports FC parameter `BATT_CAPACITY = 2800 mAh`; this is configured capacity, not confirmed physical pack capacity. The previously stated 3300 mAh was incorrect. Enter the verified pack specification from its label. |
| Battery Prediction (rough is acceptable) | Not reliably from this flight alone | Yes, approximately | Use verified pack capacity and validated consumption/current history. Handle FC reboot/counter resets; the workbook reports that the mAh counter reset after a reboot. Label the result as an estimate. |
| Drone Signal strength status (dBm; strong/medium/weak/none) | Partially | Yes, with link data and thresholds | The review workbook reports SiK `RADIO_STATUS` values and a dBm conversion, but these fields are absent from `merged.csv`. `RC_CHANNELS.rssi` is always 255 (unavailable) in this flight. Keep RC and telemetry-radio links separate, use the correct radio-specific conversion, and define tested thresholds. Treat invalid/missing readings as unknown/no signal, not as a numeric dBm value. |
| Distance from GCS to Drone (drone-to-home logic) | GPS is recorded; home reference is unreliable across reboot | Yes, if home distance is intended | Calculate horizontal distance from current GPS to a valid stored home coordinate. The workbook notes a reboot reset home position, so preserve/reinitialize the intended home. Actual GCS distance requires GCS coordinates; drone-to-home is a proxy. |
| Real-time Speed (m/s) | Yes | Yes | `VFR_HUD.groundspeed` is recorded in `merged.csv`. Update resolution is limited by telemetry and CSV sampling rates. |
| Average Speed | Yes, derivable | Yes | Calculate from groundspeed and define the period: whole session, armed/flight time, mission, or moving-only. |
| Peak/Top speed | Yes, derivable | Yes | Use the maximum valid groundspeed and filter invalid/noisy samples as needed. The workbook reports about 0.9 m/s for this test. |
| Lowest speed while moving/flying | Yes, derivable | Yes | Define an in-motion threshold, then use the minimum above it. Existing summary logic uses 0.3 m/s; preferably exclude disarmed/ground periods. |
| Total distance Target (mission waypoints) | No meaningful route in this flight | Yes, if mission is loaded | The review reports only the home item (sequence 0), with no waypoint mission. Capture mission waypoint coordinates and sum route segments. |
| Total distance Target Achieved (mission considered done) | No | Yes, with mission and completion rule | Use reached-waypoint events and/or GPS-track matching. Define when the mission is considered done and how to handle aborts or skipped waypoints. |
| Distance already covered (real-time mission progress) | GPS track is recorded; mission progress is not | Yes, with route matching | GPS path distance can be estimated but is not the same as distance along the planned route. Match live position/track to mission segments and account for GPS jitter. Current traveled-distance statistics are not mission progress. |
| Distance not covered yet / remaining | No, no planned route in this flight | Yes, with mission and progress | Calculate uncompleted route distance. Show remaining mission distance separately from return-to-home distance when battery or payload requires RTL. |
| Seed-Bomb Carried (manual input) | No | Yes, manual Python/UI input | Ask the operator for the starting count before flight and associate it with the session. |
| Seed-Bomb Dropped amount (Python logic, not drone-reported) | No confirmed drop records | Yes, if Python records each manual action | Record each accepted user-triggered drop action as an event. This confirms an attempted/reported action, not physical release unless a sensor confirms it. |
| Remaining Seed-Bomb (Python logic) | No | Yes, derived | Starting count minus recorded drops. It is a software count and may differ from physical payload if a release fails or is missed. |
| Seed-Bomb Dropped Coordinate (drone coordinate at manual drop) | GPS is recorded; no associated manual drop event | Yes, with timestamped event | When the user triggers a drop, store event time and latest valid drone GPS coordinate. Record coordinate age/quality. This is the drone's location, not the seed-bomb's measured landing point. |
| Dropped Seed-Bomb Time History (time and location summary) | No explicit drop history | Yes, from Python event records | Keep one record per manual drop with timestamp, coordinates, and status; summarize by flight. Distinguish attempted from confirmed drops if physical confirmation is unavailable. |
| IMU (research later) | Yes, basic telemetry | Yes, choose metrics later | Raw/scaled IMU, attitude, and vibration data are recorded. Select useful derived metrics later and verify units/calibration. Review findings about vibration apply only to this older flight. |
| Live feed (ESP32-CAM) | No | Yes, with camera/GCS integration | Requires an ESP32-CAM stream and a viewer in the GCS/dashboard; it is not provided by the MAVLink logger. |
| FPS (camera/stream process) | No | Yes, with instrumentation | Measure FPS at the ESP32-CAM or receiving stream process. Timestamp it if correlation with flight telemetry is needed. |
| Mapping (optional) | GPS coordinates are recorded; map display is not | Yes, with mapping integration | Plot the GPS track and drop-action points using a mapping component and basemap. Coordinates alone are not a map. |

## Summary

### Available from this specific flight

- FC-reported battery percentage, voltage, and current (with sensor/estimate caveats).
- Groundspeed, from which average, peak, and a thresholded minimum can be calculated.
- GPS positions and a GPS-track distance estimate; drone-to-home distance requires a valid, stable home reference.
- Basic IMU, attitude, and vibration telemetry.
- The review workbook includes SiK radio RSSI observations, but those fields are not in `merged.csv`; RC RSSI is unavailable (`255`).

### Requires operator input or software/system support

- Confirmed battery pack specifications; then rough battery prediction using trustworthy consumption data.
- Mission waypoint upload/capture and definitions for achieved/remaining distance.
- Manual starting payload count and Python-side logging of each user-triggered drop action, synchronized to current GPS/time.
- Signal logging and radio-specific dBm/strength thresholds; distinguish RC link from telemetry-radio link.
- ESP32-CAM feed/FPS integration and a map display.

For future flights, validate data using the current Pixhawk 6C Mini and its actual outputs. The reviewed flight's `fmuv2` banner, battery readings, signal issues, and flight events apply only to that older test unless independently reproduced.
