# Complete Data Requirements

**Scope:** Drone flight telemetry, operator/dropper data, ESP32-CAM data, and their display/integration.  
**Status:** Requirements and proposed collection/processing behavior; this is not a claim that every item is already implemented.

## 1. Battery — drone / flight controller

- **Battery percentage:** collect the flight controller's reported remaining percentage. Treat as an estimate and validate it against the actual battery behavior.
- **Battery current:** collect and display in amperes (A), with unit conversion and sensor calibration checked.
- **Battery voltage:** collect and display in volts (V), with voltage scaling checked against a meter/known-good measurement.
- **Battery size/specification:** enter the verified physical pack capacity/specification (for example, mAh) as operator/configuration data. Do not assume the FC `BATT_CAPACITY` parameter proves the pack's real capacity.
- **Battery prediction:** provide an approximate remaining-energy or flight-time estimate from verified pack capacity and consumption/current history. Clearly label it as an estimate and handle FC reboot/counter-reset behavior.

## 2. Signal and position — drone / link telemetry

- **Drone signal strength/status:** identify which link is being represented (RC control link or telemetry radio); these are separate links and must not be conflated. Convert to dBm only using the correct hardware-specific conversion. Classify signal as **Strong**, **Medium**, **Weak**, or **None/Unknown** using configured thresholds. Missing/invalid values must not be presented as real dBm readings.
- **Drone-to-home distance:** calculate horizontal distance from current drone GPS coordinates to a valid home coordinate. This is the intended proxy for “distance from GCS to drone.” If literal GCS-to-drone distance is required, GCS coordinates must also be supplied. Preserve or deliberately reset home coordinates across flight-controller reboots.

## 3. Speed — drone telemetry

- **Real-time speed:** display groundspeed in metres per second (m/s).
- **Average speed:** calculate over a clearly defined window (for example, armed flight, mission, or moving-only period).
- **Peak/top speed:** report the maximum valid groundspeed for the selected window.
- **Lowest speed while moving/flying:** define a movement threshold and exclude non-flight/disarmed samples where appropriate; report the minimum valid speed above that threshold.

## 4. Mission distance — drone mission and GPS

- **Total planned target distance:** sum route segments between uploaded mission waypoint coordinates.
- **Target distance achieved:** report achieved mission distance when the mission completion condition is met. Define completion explicitly and handle aborts, RTL, and skipped waypoints.
- **Distance already covered:** estimate mission progress in real time by matching the drone's GPS position/track to the planned route. This is distinct from total GPS path length.
- **Distance not covered / remaining:** calculate remaining mission-route distance from the planned route and progress. Show **remaining mission distance** separately from **return-to-home distance** when the vehicle returns due to battery or payload limits.

## 5. Seed-bomb dropper — operator/Python application linked to drone GPS

- **Seed-bombs carried:** ask the operator for the initial count before flight and associate it with the session.
- **Seed-bombs dropped:** the Python application records each accepted user-triggered drop action. Unless a sensor confirms release, describe this as an attempted/reported drop, not verified physical release.
- **Remaining seed-bombs:** calculate initial count minus recorded drops. Indicate that software count may differ from physical payload if a release fails or an event is missed.
- **Drop coordinate:** at each manual drop action, record the drone's latest valid GPS coordinates and event time. Also retain position quality/age. This is the drone location at the action, not the payload's measured landing location.
- **Drop time history:** keep a per-event history with timestamp, coordinate, and event status/outcome; provide a session summary.

## 6. IMU — drone telemetry

- **IMU data:** details/derived indicators to be selected after further research. Candidate recorded inputs include raw/scaled IMU, attitude, and vibration. Document units and calibration before interpreting or deriving metrics.

## 7. Camera — ESP32-CAM

- **Live feed:** display the ESP32-CAM video stream in the GCS/dashboard.
- **FPS:** measure frames per second at the camera or receiving stream process. Include timestamps if camera metrics/frames need alignment with flight events.

## 8. Mapping — integrated drone and camera/GCS display (optional)

- Display the drone GPS track and recorded drop-action coordinates on a map.
- Mapping requires a map/dashboard component and basemap. GPS coordinates are supplied by the drone; the map view itself is an application/integration feature. Camera imagery may be shown alongside the map if the ESP32-CAM feed is integrated.
