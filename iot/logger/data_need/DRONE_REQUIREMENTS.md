# Drone Data Requirements

**Data sources:** Pixhawk/flight-controller MAVLink telemetry, mission data, GPS, and operator inputs recorded by the Python application. ESP32-CAM-specific requirements are in [`ESP32_CAM_REQUIREMENTS.md`](ESP32_CAM_REQUIREMENTS.md).

## Battery

- Battery percentage reported by the FC; treat as an estimate and validate it.
- Battery current displayed in amperes (A), with correct units and sensor calibration.
- Battery voltage displayed in volts (V), with voltage scaling verified.
- Verified physical battery size/specification (for example, mAh), entered manually or through configuration. The FC `BATT_CAPACITY` is only a configured value and may not match the physical pack.
- Approximate remaining-energy or flight-time prediction from verified capacity and consumption/current history. Document uncertainty and handle FC reboot/counter resets.

## Signal and position

- Signal strength/status for the selected link. Keep RC control-link quality separate from telemetry-radio quality. Convert values to dBm only with the correct radio-specific conversion and classify using configured Strong/Medium/Weak/None-or-Unknown thresholds. Missing data must remain unknown rather than being shown as a numeric signal value.
- Drone-to-home distance from current GPS and a valid home coordinate. This is the proxy requested for drone-to-GCS distance; literal GCS distance requires GCS coordinates. Preserve or explicitly reset home across FC reboot.

## Speed

- Real-time groundspeed in m/s.
- Average speed over a defined period (flight, mission, or moving-only).
- Peak valid groundspeed.
- Lowest speed while moving/flying, using a defined threshold and excluding non-flight samples as appropriate.

## Mission distance

- Total planned distance by summing segments between uploaded mission waypoints.
- Achieved target distance when a clearly defined mission-completion condition is met; handle aborts, RTL, and skipped waypoints.
- Real-time mission distance covered by matching GPS position/track to the planned route. Keep this distinct from total GPS path length.
- Remaining mission-route distance. Display separately from distance required to return home when battery or payload limits trigger RTL.

## Dropper and operator input

- Before flight, ask the operator to enter the initial seed-bomb count and associate it with the session.
- For every user-triggered drop action, have the Python application record timestamp and status. Without independent release sensing, this is an attempted/reported drop, not proof of physical release.
- Calculate remaining count as initial count minus recorded drop actions, and indicate possible mismatch from failed or missed releases.
- At each action, record the latest valid drone GPS coordinate, event timestamp, and position quality/age. This is the drone's location at the action, not the payload's measured landing point.
- Keep a drop-event history and per-flight summary with timestamp, coordinates, and status/outcome.

## IMU

- IMU-derived requirements are pending further research. Candidate telemetry includes raw/scaled IMU, attitude, and vibration; confirm units and calibration before interpreting metrics.

## Mapping data supplied by drone

- Supply GPS track and drop-action coordinates to the mapping/dashboard component. The map UI and basemap are integration requirements, not raw flight-controller telemetry.
