# Data Requirements

This folder contains the human-readable requirements for data collected or displayed by the drone system. Use the version that matches the task:

- [`ALL_REQUIREMENTS.md`](ALL_REQUIREMENTS.md) — complete requirements across the drone and ESP32-CAM systems, including shared integration needs.
- [`DRONE_REQUIREMENTS.md`](DRONE_REQUIREMENTS.md) — data sourced from the Pixhawk/drone, plus operator-entered payload details and Python-side drop-event records linked to drone telemetry.
- [`ESP32_CAM_REQUIREMENTS.md`](ESP32_CAM_REQUIREMENTS.md) — camera feed and camera/stream FPS sourced from the ESP32-CAM system.

## How to interpret the requirements

- **Source** says which system provides the original data. A calculated metric may depend on more than one source.
- **Manual input** means an operator must enter or verify the value; it is not automatically measured by the flight controller.
- **Derived** means software calculates a result from recorded inputs. Definitions and assumptions should be documented, such as the moving-speed threshold or what counts as mission completion.
- **Integration** means another component is required, such as the GCS/dashboard, camera stream, mapping view, or Python dropper interface.
- Drone-to-home distance is used as the requested proxy for drone-to-GCS distance. It is not literal GCS distance unless GCS coordinates are available.
- A logged drop-button action is evidence of an attempted/reported drop, not proof that a payload physically released. Record this distinction unless a release sensor is added.
- Battery capacity must be verified from the physical pack. A flight-controller `BATT_CAPACITY` parameter is configuration, not confirmation of the actual battery specification.

## Relationship to existing files

These files are the maintained, easy-to-read requirements. The original `Data_need.txt` is retained as the source notes. The separate assessment artifacts (`DATA_NEED_LOG_ASSESSMENT.*`) discuss whether a particular recorded test flight contained the data; they are not requirements documents and may be gitignored.
