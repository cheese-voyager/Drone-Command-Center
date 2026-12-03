# ESP32-CAM Stepper / Dropper Firmware

`stepper.ino` is the ESP32-CAM AI Thinker firmware from the `esp` feature
branch. It includes OV2640 streaming, Wi-Fi AP/STA, HTTP control/status,
ESP-NOW command receive and telemetry broadcast, LittleFS event logs, and a
watchdog.

## Important hardware conflict

The current firmware's stepper pins are GPIO 12, 13, 14, and 15. Those are
also camera data pins on the configured AI Thinker board (GPIO 12-15 map to
Y7-Y4). As written, the camera and stepper cannot operate together on the
same ESP32-CAM. Do not use this pin map for combined operation. Use an
independently validated board-specific pin allocation or control the motor
from the standard ESP32 firmware in `../stepper_esp32/stepper_esp32.ino`.

Power the motor through an appropriate external supply and motor driver, not
from ESP32 GPIO. Share ground between the ESP32 and driver.

## Setup and network caution

Configure Arduino IDE or PlatformIO for an ESP32-CAM AI Thinker board with the
ESP32 Arduino core and its camera, ESP-NOW, LittleFS, Preferences, and HTTP
server components. The firmware serves the REST API on port 80 and MJPEG at
port 81. The AP defaults to `ESP32CAM-Drone-AP` with password `12345678`.
Change that default and use only on a trusted isolated network: the HTTP
control endpoints have no authentication.
