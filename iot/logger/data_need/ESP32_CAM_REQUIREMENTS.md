# ESP32-CAM Data Requirements

**Data source:** ESP32-CAM and its camera/streaming process. These data are separate from Pixhawk/MAVLink telemetry. Combined requirements are in [`ALL_REQUIREMENTS.md`](ALL_REQUIREMENTS.md).

## Camera feed

- Provide a live ESP32-CAM video feed that can be viewed in the GCS/dashboard.
- Identify whether the displayed feed is direct from the camera or relayed through another streaming process.

## Frame rate

- Measure and expose frames per second (FPS) from the ESP32-CAM or receiving stream process.
- Timestamp FPS measurements if they need to be correlated with flight telemetry or video events.

## Optional mapping/display integration

- The camera feed may be displayed alongside drone position, GPS track, and drop-event markers.
- Drone GPS and drop coordinates come from the drone/Python flight system; the ESP32-CAM provides video, not drone GPS by itself.
- Map display requires a separate dashboard/map component and basemap data.
