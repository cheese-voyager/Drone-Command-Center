# Standard ESP32 Stepper / Dropper Firmware

`stepper_esp32.ino` targets a standard ESP32 DevKit with a 28BYJ-48 stepper
and ULN2003 driver. It provides non-blocking CW/CCW/DROP control over HTTP,
USB serial, and ESP-NOW, plus status, LittleFS CSV logging, Wi-Fi AP/STA setup,
and a watchdog.

## Wiring and safety

The sketch uses GPIO 19, 18, 5, and 17 for ULN2003 IN1-IN4. Verify that this
mapping matches your board and doesn't conflict with attached hardware. Use a
separate motor supply appropriate for the motor and driver; share ground with
the ESP32. Never power the motor from a GPIO pin.

The AP defaults to `ESP32-Drone-Dropper-AP` with password `12345678`. Change
this default before operating outside an isolated test network. The HTTP
control endpoints have no authentication, so restrict them to a trusted,
isolated network.

## Setup

Configure Arduino IDE or PlatformIO for the target ESP32 board. The ESP32
Arduino core must provide ESP-NOW, LittleFS, Preferences, and HTTP server APIs.
The REST API is served on port 80. With no saved station Wi-Fi, connect to the
configured AP.
