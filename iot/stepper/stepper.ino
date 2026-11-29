#include "esp_camera.h"
#include <WiFi.h>
#include <esp_now.h>
#include <esp_task_wdt.h>
#include <LittleFS.h>
#include <Preferences.h>
#include "esp_timer.h"
#include "img_converters.h"
#include "Arduino.h"
#include "fb_gfx.h"
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"
#include "esp_http_server.h"

// ============================================================================
// 1. KONFIGURASI HARDWARE WATCHDOG TIMER (WDT)
// ============================================================================
#define WDT_TIMEOUT_SECONDS 8

// ============================================================================
// 2. KONFIGURASI PIN CAMERA ESP32-CAM (MODEL: AI THINKER / CAM-S)
// ============================================================================
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27
#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5
#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22

// ============================================================================
// 3. KONFIGURASI PIN MOTOR STEPPER 28BYJ-48 (ULN2003 DRIVER)
// ============================================================================
#define PIN_IN1 12
#define PIN_IN2 13
#define PIN_IN3 14
#define PIN_IN4 15
#define PIN_FLASH_LED 4

const int DEFAULT_STEPS_PER_REV = 2048;

// Urutan eksitasi 4-fase (IN1, IN2, IN3, IN4) yang setara dengan Stepper(2048, IN1, IN3, IN2, IN4)
const int STEP_SEQUENCE[4][4] = {
  {HIGH, HIGH, LOW,  LOW },
  {LOW,  HIGH, HIGH, LOW },
  {LOW,  LOW,  HIGH, HIGH},
  {HIGH, LOW,  LOW,  HIGH}
};

// ============================================================================
// 4. KONFIGURASI JARINGAN WI-FI DINAMIS (DISIMPAN DI NVS PREFERENCES)
// ============================================================================
Preferences preferences;
String wifiSSID = "sudo ribut";
String wifiPass = "Luckiest2309";
const char* AP_SSID   = "ESP32CAM-Drone-AP";
const char* AP_PASS   = "12345678";

// ============================================================================
// 5. STRUKTUR PROTOKOL ESP-NOW
// ============================================================================
typedef struct struct_espnow_command {
  char command[16];
  int steps;
  int speedRPM;
} struct_espnow_command;

typedef struct struct_espnow_telemetry {
  unsigned long uptimeMs;
  char status[16];
  int dropsCount;
  int remainingPayload;
  unsigned long totalSteps;
} struct_espnow_telemetry;

struct_espnow_command incomingEspNowCmd;
struct_espnow_telemetry outgoingEspNowTelem;

// ============================================================================
// 6. VARIABEL TELEMETRI DAN STATUS SISTEM
// ============================================================================
struct StepperTelemetry {
  volatile bool isRunning;
  volatile int direction;
  volatile long stepsRemaining;
  volatile int currentPhase;
  unsigned long stepIntervalMicros;

  int speedRPM;
  int stepsPerDrop;
  int totalDrops;
  int remainingPayload;
  unsigned long totalSteps;
  String statusText;
};

StepperTelemetry telemetry = {
  false, 0, 0, 0, 5859,
  5, DEFAULT_STEPS_PER_REV, 0, 10, 0, "IDLE"
};

unsigned long lastStepMicros = 0;
unsigned long lastEspNowBroadcast = 0;
const char* LOG_FILE_PATH = "/stepper_log.csv";

httpd_handle_t stream_httpd = NULL;
httpd_handle_t camera_httpd = NULL;

#define PART_BOUNDARY "123456789000000000000987654321"
static const char* _STREAM_CONTENT_TYPE = "multipart/x-mixed-replace;boundary=" PART_BOUNDARY;
static const char* _STREAM_BOUNDARY = "\r\n--" PART_BOUNDARY "\r\n";
static const char* _STREAM_PART = "Content-Type: image/jpeg\r\nContent-Length: %u\r\n\r\n";

void initFileSystem();
void logEvent(const String& eventType, const String& dirStr, long steps, const String& status);
void updateStepInterval();
void releaseMotorPins();
void executeSingleStep(int dir);
void startMotion(int dir, long steps, const String& eventType);
void stopMotion();
String getTelemetryJson();
void initCamera();
void initEspNow();
void onEspNowDataRecv(const uint8_t * mac, const uint8_t *incomingData, int len);
void startCameraServer();

void updateStepInterval() {
  if (telemetry.speedRPM < 1) telemetry.speedRPM = 1;
  if (telemetry.speedRPM > 15) telemetry.speedRPM = 15;
  unsigned long interval = 60000000UL / ((unsigned long)telemetry.speedRPM * (unsigned long)DEFAULT_STEPS_PER_REV);
  telemetry.stepIntervalMicros = interval;
}

void releaseMotorPins() {
  digitalWrite(PIN_IN1, LOW);
  digitalWrite(PIN_IN2, LOW);
  digitalWrite(PIN_IN3, LOW);
  digitalWrite(PIN_IN4, LOW);
}

void executeSingleStep(int dir) {
  if (dir > 0) {
    telemetry.currentPhase = (telemetry.currentPhase + 1) % 4;
  } else {
    telemetry.currentPhase = (telemetry.currentPhase + 3) % 4;
  }

  digitalWrite(PIN_IN1, STEP_SEQUENCE[telemetry.currentPhase][0]);
  digitalWrite(PIN_IN2, STEP_SEQUENCE[telemetry.currentPhase][1]);
  digitalWrite(PIN_IN3, STEP_SEQUENCE[telemetry.currentPhase][2]);
  digitalWrite(PIN_IN4, STEP_SEQUENCE[telemetry.currentPhase][3]);

  telemetry.totalSteps++;
}

void startMotion(int dir, long steps, const String& eventType) {
  if (telemetry.isRunning) {
    stopMotion();
  }

  telemetry.direction = dir;
  telemetry.stepsRemaining = steps;
  telemetry.isRunning = true;
  telemetry.statusText = "RUNNING";
  updateStepInterval();

  String dirStr = (dir > 0) ? "CW" : "CCW";
  logEvent(eventType + "_START", dirStr, steps, telemetry.statusText);
}

void stopMotion() {
  telemetry.isRunning = false;
  telemetry.direction = 0;
  telemetry.stepsRemaining = 0;
  telemetry.statusText = "STOPPED";
  releaseMotorPins();
  logEvent("EMERGENCY_STOP", "NONE", 0, telemetry.statusText);
}

void initFileSystem() {
  if (!LittleFS.begin(true)) {
    Serial.println("[ERROR] Gagal melakukan inisialisasi LittleFS!");
    return;
  }
  Serial.println("[OK] LittleFS berhasil dimuat pada Flash ESP32.");

  if (!LittleFS.exists(LOG_FILE_PATH)) {
    File file = LittleFS.open(LOG_FILE_PATH, FILE_WRITE);
    if (file) {
      file.println("timestamp_ms,event,direction,steps,total_steps,drops_count,remaining_payload,speed_rpm,status");
      file.close();
      Serial.println("[OK] Header CSV log stepper berhasil dibuat.");
    }
  }
}

void logEvent(const String& eventType, const String& dirStr, long steps, const String& status) {
  File file = LittleFS.open(LOG_FILE_PATH, FILE_APPEND);
  if (!file) return;

  unsigned long now = millis();
  file.printf("%lu,%s,%s,%ld,%lu,%d,%d,%d,%s\n",
    now,
    eventType.c_str(),
    dirStr.c_str(),
    steps,
    telemetry.totalSteps,
    telemetry.totalDrops,
    telemetry.remainingPayload,
    telemetry.speedRPM,
    status.c_str()
  );
  file.close();

  Serial.printf("LOG_STEPPER: %lu | %s | %s | Steps:%ld | Total:%lu | Drops:%d | Sisa:%d | %s\n",
    now, eventType.c_str(), dirStr.c_str(), steps,
    telemetry.totalSteps, telemetry.totalDrops, telemetry.remainingPayload, status.c_str());
}

String getTelemetryJson() {
  String json = "{";
  json += "\"uptime_ms\":" + String(millis()) + ",";
  json += "\"status\":\"" + telemetry.statusText + "\",";
  json += "\"direction\":\"" + String(telemetry.direction > 0 ? "CW" : (telemetry.direction < 0 ? "CCW" : "NONE")) + "\",";
  json += "\"steps_remaining\":" + String(telemetry.stepsRemaining) + ",";
  json += "\"speed_rpm\":" + String(telemetry.speedRPM) + ",";
  json += "\"total_drops\":" + String(telemetry.totalDrops) + ",";
  json += "\"remaining_payload\":" + String(telemetry.remainingPayload) + ",";
  json += "\"total_steps\":" + String(telemetry.totalSteps) + ",";
  json += "\"steps_per_drop\":" + String(telemetry.stepsPerDrop) + ",";
  json += "\"espnow_active\":true,";
  json += "\"wdt_active\":true";
  json += "}";
  return json;
}

void onEspNowDataRecv(const uint8_t * mac, const uint8_t *incomingData, int len) {
  if (len == sizeof(struct_espnow_command)) {
    memcpy(&incomingEspNowCmd, incomingData, sizeof(incomingEspNowCmd));
    Serial.printf("[ESP-NOW] Perintah diterima: %s | Steps: %d | RPM: %d\n",
      incomingEspNowCmd.command, incomingEspNowCmd.steps, incomingEspNowCmd.speedRPM);

    String cmd = String(incomingEspNowCmd.command);
    if (incomingEspNowCmd.speedRPM > 0) {
      telemetry.speedRPM = incomingEspNowCmd.speedRPM;
      updateStepInterval();
    }

    if (cmd == "DROP") {
      if (telemetry.remainingPayload > 0) {
        telemetry.totalDrops++;
        telemetry.remainingPayload--;
        startMotion(1, telemetry.stepsPerDrop, "DROP");
      }
    } else if (cmd == "CW") {
      int s = (incomingEspNowCmd.steps > 0) ? incomingEspNowCmd.steps : telemetry.stepsPerDrop;
      startMotion(1, s, "ROTATE_CW");
    } else if (cmd == "CCW") {
      int s = (incomingEspNowCmd.steps > 0) ? incomingEspNowCmd.steps : telemetry.stepsPerDrop;
      startMotion(-1, s, "ROTATE_CCW");
    } else if (cmd == "STOP") {
      stopMotion();
    }
  }
}

void initEspNow() {
  if (esp_now_init() != ESP_OK) {
    Serial.println("[ERROR] Inisialisasi ESP-NOW gagal!");
    return;
  }
  Serial.println("[OK] Protokol ESP-NOW berhasil diaktifkan.");
  esp_now_register_recv_cb(esp_now_recv_cb_t(onEspNowDataRecv));
}

void initCamera() {
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;
  config.pin_d0 = Y2_GPIO_NUM;
  config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM;
  config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM;
  config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM;
  config.pin_d7 = Y9_GPIO_NUM;
  config.pin_xclk = XCLK_GPIO_NUM;
  config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM;
  config.pin_href = HREF_GPIO_NUM;
  config.pin_sccb_sda = SIOD_GPIO_NUM;
  config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM;
  config.pin_reset = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;

  if (psramFound()) {
    config.frame_size = FRAMESIZE_VGA;
    config.jpeg_quality = 12;
    config.fb_count = 2;
  } else {
    config.frame_size = FRAMESIZE_CIF;
    config.jpeg_quality = 14;
    config.fb_count = 1;
  }

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("[ERROR] Inisialisasi kamera gagal dengan kode error: 0x%x\n", err);
    return;
  }
  Serial.println("[OK] Sensor kamera OV2640 berhasil diinisialisasi.");

  sensor_t * s = esp_camera_sensor_get();
  if (s != NULL) {
    s->set_vflip(s, 1);
    s->set_brightness(s, 1);
    s->set_saturation(s, 0);
  }
}

static esp_err_t stream_handler(httpd_req_t *req) {
  camera_fb_t * fb = NULL;
  esp_err_t res = ESP_OK;
  size_t _jpg_buf_len = 0;
  uint8_t * _jpg_buf = NULL;
  char * part_buf[64];

  res = httpd_resp_set_type(req, _STREAM_CONTENT_TYPE);
  if (res != ESP_OK) return res;

  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");

  while (true) {
    esp_task_wdt_reset();

    fb = esp_camera_fb_get();
    if (!fb) {
      Serial.println("[WARN] Pengambilan frame kamera gagal");
      res = ESP_FAIL;
    } else {
      _jpg_buf_len = fb->len;
      _jpg_buf = fb->buf;
    }

    if (res == ESP_OK) {
      size_t hlen = snprintf((char *)part_buf, 64, _STREAM_PART, _jpg_buf_len);
      res = httpd_resp_send_chunk(req, (const char *)part_buf, hlen);
    }
    if (res == ESP_OK) {
      res = httpd_resp_send_chunk(req, (const char *)_jpg_buf, _jpg_buf_len);
    }
    if (res == ESP_OK) {
      res = httpd_resp_send_chunk(req, _STREAM_BOUNDARY, strlen(_STREAM_BOUNDARY));
    }

    if (fb) {
      esp_camera_fb_return(fb);
      fb = NULL;
      _jpg_buf = NULL;
    } else if (_jpg_buf) {
      free(_jpg_buf);
      _jpg_buf = NULL;
    }

    if (res != ESP_OK) {
      break;
    }
    vTaskDelay(pdMS_TO_TICKS(15));
  }
  return res;
}

static esp_err_t capture_handler(httpd_req_t *req) {
  esp_task_wdt_reset();
  camera_fb_t * fb = esp_camera_fb_get();
  if (!fb) {
    httpd_resp_send_500(req);
    return ESP_FAIL;
  }

  httpd_resp_set_type(req, "image/jpeg");
  httpd_resp_set_hdr(req, "Content-Disposition", "inline; filename=capture.jpg");
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");

  esp_err_t res = httpd_resp_send(req, (const char *)fb->buf, fb->len);
  esp_camera_fb_return(fb);
  return res;
}

static esp_err_t status_handler(httpd_req_t *req) {
  String json = getTelemetryJson();
  httpd_resp_set_type(req, "application/json");
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
  return httpd_resp_send(req, json.c_str(), json.length());
}

static esp_err_t control_handler(httpd_req_t *req) {
  char buf[256];
  int ret, remaining = req->content_len;
  String query = "";

  if (httpd_req_get_url_query_str(req, buf, sizeof(buf)) == ESP_OK) {
    query = String(buf);
  } else if (remaining > 0 && remaining < sizeof(buf)) {
    ret = httpd_req_recv(req, buf, remaining);
    if (ret > 0) {
      buf[ret] = '\0';
      query = String(buf);
    }
  }

  String cmd = "";
  int stepsVal = telemetry.stepsPerDrop;
  int speedVal = telemetry.speedRPM;
  int payloadVal = telemetry.remainingPayload;

  int cmdIdx = query.indexOf("cmd=");
  if (cmdIdx >= 0) {
    int endIdx = query.indexOf('&', cmdIdx);
    cmd = (endIdx >= 0) ? query.substring(cmdIdx + 4, endIdx) : query.substring(cmdIdx + 4);
  }

  int stepsIdx = query.indexOf("steps=");
  if (stepsIdx >= 0) {
    int endIdx = query.indexOf('&', stepsIdx);
    stepsVal = ((endIdx >= 0) ? query.substring(stepsIdx + 6, endIdx) : query.substring(stepsIdx + 6)).toInt();
  }

  int speedIdx = query.indexOf("speed=");
  if (speedIdx >= 0) {
    int endIdx = query.indexOf('&', speedIdx);
    speedVal = ((endIdx >= 0) ? query.substring(speedIdx + 6, endIdx) : query.substring(speedIdx + 6)).toInt();
    if (speedVal > 0) {
      telemetry.speedRPM = speedVal;
      updateStepInterval();
    }
  }

  int payloadIdx = query.indexOf("payload=");
  if (payloadIdx >= 0) {
    int endIdx = query.indexOf('&', payloadIdx);
    payloadVal = ((endIdx >= 0) ? query.substring(payloadIdx + 8, endIdx) : query.substring(payloadIdx + 8)).toInt();
    telemetry.remainingPayload = payloadVal;
  }

  Serial.printf("[API] Eksekusi perintah: %s | Steps: %d | RPM: %d\n", cmd.c_str(), stepsVal, speedVal);

  if (cmd == "DROP") {
    if (telemetry.remainingPayload > 0) {
      telemetry.totalDrops++;
      telemetry.remainingPayload--;
      startMotion(1, telemetry.stepsPerDrop, "DROP");
    }
  } else if (cmd == "CW") {
    startMotion(1, stepsVal, "ROTATE_CW");
  } else if (cmd == "CCW") {
    startMotion(-1, stepsVal, "ROTATE_CCW");
  } else if (cmd == "STOP") {
    stopMotion();
  } else if (cmd == "RESET_COUNTER") {
    telemetry.totalDrops = 0;
    telemetry.totalSteps = 0;
    logEvent("RESET_COUNTER", "NONE", 0, "IDLE");
  } else if (cmd == "SET_WIFI") {
    int sIdx = query.indexOf("ssid=");
    int pIdx = query.indexOf("pass=");
    if (sIdx >= 0) {
      int sEnd = query.indexOf('&', sIdx);
      String newSsid = (sEnd >= 0) ? query.substring(sIdx + 5, sEnd) : query.substring(sIdx + 5);
      String newPass = (pIdx >= 0) ? query.substring(pIdx + 5) : "";
      preferences.begin("wifi_cfg", false);
      preferences.putString("ssid", newSsid);
      preferences.putString("pass", newPass);
      preferences.end();
      httpd_resp_send(req, "{\"status\":\"ok\",\"message\":\"WiFi saved, restarting\"}", HTTPD_RESP_USE_STRLEN);
      delay(500);
      ESP.restart();
      return ESP_OK;
    }
  }

  httpd_resp_set_type(req, "application/json");
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
  String resp = "{\"status\":\"ok\",\"action\":\"" + cmd + "\"}";
  return httpd_resp_send(req, resp.c_str(), resp.length());
}

static esp_err_t download_log_handler(httpd_req_t *req) {
  if (!LittleFS.exists(LOG_FILE_PATH)) {
    httpd_resp_send_404(req);
    return ESP_FAIL;
  }

  File file = LittleFS.open(LOG_FILE_PATH, FILE_READ);
  if (!file) {
    httpd_resp_send_500(req);
    return ESP_FAIL;
  }

  httpd_resp_set_type(req, "text/csv");
  httpd_resp_set_hdr(req, "Content-Disposition", "attachment; filename=stepper_log.csv");
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");

  char buffer[512];
  while (file.available()) {
    int bytesRead = file.readBytes(buffer, sizeof(buffer));
    if (bytesRead > 0) {
      httpd_resp_send_chunk(req, buffer, bytesRead);
    }
  }
  file.close();
  return httpd_resp_send_chunk(req, NULL, 0);
}

static esp_err_t clear_log_handler(httpd_req_t *req) {
  File file = LittleFS.open(LOG_FILE_PATH, FILE_WRITE);
  if (file) {
    file.println("timestamp_ms,event,direction,steps,total_steps,drops_count,remaining_payload,speed_rpm,status");
    file.close();
  }
  httpd_resp_set_type(req, "text/plain");
  httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
  return httpd_resp_send(req, "Log reset berhasil.", HTTPD_RESP_USE_STRLEN);
}

static esp_err_t index_handler(httpd_req_t *req) {
  const char* html = "<!DOCTYPE html><html><head><title>ESP32-CAM S Dropper</title>"
    "<meta name='viewport' content='width=device-width,initial-scale=1'>"
    "<style>body{background:#0f172a;color:#f8fafc;font-family:sans-serif;text-align:center;padding:15px;margin:0}"
    "img{max-width:100%;border-radius:10px;box-shadow:0 4px 6px rgba(0,0,0,0.4)}"
    "button{padding:12px 18px;margin:6px;font-size:15px;font-weight:bold;border:none;border-radius:6px;cursor:pointer;color:white}"
    ".btn-drop{background:#10b981}.btn-cw{background:#0284c7}.btn-ccw{background:#6366f1}.btn-stop{background:#ef4444}"
    "</style></head><body>"
    "<h2>🌱 ESP32-CAM S Stepper & Live Feed</h2>"
    "<img src='/stream' alt='Live Video Feed'><br><br>"
    "<button class='btn-drop' onclick=\"fetch('/api/control?cmd=DROP',{method:'POST'})\">🌱 DROP 1 BENIH</button>"
    "<button class='btn-cw' onclick=\"fetch('/api/control?cmd=CW',{method:'POST'})\">↻ PUTAR CW</button>"
    "<button class='btn-ccw' onclick=\"fetch('/api/control?cmd=CCW',{method:'POST'})\">↺ PUTAR CCW</button>"
    "<button class='btn-stop' onclick=\"fetch('/api/control?cmd=STOP',{method:'POST'})\">⏹ STOP</button>"
    "</body></html>";
  httpd_resp_set_type(req, "text/html");
  return httpd_resp_send(req, html, HTTPD_RESP_USE_STRLEN);
}

void startCameraServer() {
  httpd_config_t config = HTTPD_DEFAULT_CONFIG();
  config.server_port = 80;
  config.ctrl_port = 32768;

  httpd_uri_t index_uri = { .uri = "/", .method = HTTP_GET, .handler = index_handler, .user_ctx = NULL };
  httpd_uri_t capture_uri = { .uri = "/capture", .method = HTTP_GET, .handler = capture_handler, .user_ctx = NULL };
  httpd_uri_t status_uri = { .uri = "/api/status", .method = HTTP_GET, .handler = status_handler, .user_ctx = NULL };
  httpd_uri_t control_uri = { .uri = "/api/control", .method = HTTP_POST, .handler = control_handler, .user_ctx = NULL };
  httpd_uri_t download_uri = { .uri = "/api/download_log", .method = HTTP_GET, .handler = download_log_handler, .user_ctx = NULL };
  httpd_uri_t clear_uri = { .uri = "/api/clear_log", .method = HTTP_POST, .handler = clear_log_handler, .user_ctx = NULL };

  if (httpd_start(&camera_httpd, &config) == ESP_OK) {
    httpd_register_uri_handler(camera_httpd, &index_uri);
    httpd_register_uri_handler(camera_httpd, &capture_uri);
    httpd_register_uri_handler(camera_httpd, &status_uri);
    httpd_register_uri_handler(camera_httpd, &control_uri);
    httpd_register_uri_handler(camera_httpd, &download_uri);
    httpd_register_uri_handler(camera_httpd, &clear_uri);
    Serial.println("[OK] HTTP Server Kamera & API aktif pada port 80.");
  }

  config.server_port = 81;
  config.ctrl_port = 32769;
  httpd_uri_t stream_uri = { .uri = "/stream", .method = HTTP_GET, .handler = stream_handler, .user_ctx = NULL };

  if (httpd_start(&stream_httpd, &config) == ESP_OK) {
    httpd_register_uri_handler(stream_httpd, &stream_uri);
    Serial.println("[OK] Server Live Stream MJPEG aktif pada port 81 (/stream).");
  }
}

void setup() {
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0);

  Serial.begin(115200);
  delay(100);
  Serial.println("\n[BOOT] Memulai Booting ESP32-CAM S Stepper & Live Camera...");

  pinMode(PIN_FLASH_LED, OUTPUT);
  digitalWrite(PIN_FLASH_LED, LOW);

  pinMode(PIN_IN1, OUTPUT);
  pinMode(PIN_IN2, OUTPUT);
  pinMode(PIN_IN3, OUTPUT);
  pinMode(PIN_IN4, OUTPUT);
  releaseMotorPins();

  initFileSystem();
  updateStepInterval();
  initCamera();

  WiFi.mode(WIFI_AP_STA);
  preferences.begin("wifi_cfg", true);
  wifiSSID = preferences.getString("ssid", "");
  wifiPass = preferences.getString("pass", "");
  preferences.end();

  bool connected = false;
  if (wifiSSID.length() > 0) {
    WiFi.begin(wifiSSID.c_str(), wifiPass.c_str());
    Serial.print("[INFO] Menghubungkan ke Wi-Fi tersimpan: ");
    Serial.println(wifiSSID);

    unsigned long startConnect = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - startConnect < 7000) {
      delay(500);
      Serial.print(".");
    }
    connected = (WiFi.status() == WL_CONNECTED);
  }

  if (connected) {
    Serial.println("\n[OK] Terhubung ke Wi-Fi Stasiun!");
    Serial.print("[INFO] Alamat IP Kamera: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n[INFO] Mode Access Point aktif. Hubungkan ke hotspot untuk input Wi-Fi.");
    WiFi.softAP(AP_SSID, AP_PASS);
    Serial.print("[INFO] Hotspot Aktif: ");
    Serial.println(AP_SSID);
    Serial.print("[INFO] Alamat IP SoftAP: ");
    Serial.println(WiFi.softAPIP());
  }

  initEspNow();
  startCameraServer();

#if ESP_IDF_VERSION >= ESP_IDF_VERSION_VAL(5, 0, 0)
  esp_task_wdt_config_t twdt_config = {
    .timeout_ms = WDT_TIMEOUT_SECONDS * 1000,
    .idle_core_mask = 0,
    .trigger_panic = true,
  };
  esp_task_wdt_reconfigure(&twdt_config);
#else
  esp_task_wdt_init(WDT_TIMEOUT_SECONDS, true);
#endif
  esp_task_wdt_add(NULL);
  Serial.println("[OK] Hardware Watchdog Timer (WDT) 8 Detik Aktif.");

  logEvent("SYSTEM_BOOT", "NONE", 0, "IDLE");
  Serial.println("[READY] ESP32-CAM S Siap Beroperasi Penuh.");
}

void loop() {
  esp_task_wdt_reset();

  unsigned long currentMicros = micros();

  if (telemetry.isRunning && (currentMicros - lastStepMicros >= telemetry.stepIntervalMicros)) {
    lastStepMicros = currentMicros;

    if (telemetry.stepsRemaining > 0) {
      executeSingleStep(telemetry.direction);
      telemetry.stepsRemaining--;

      if (telemetry.stepsRemaining == 0) {
        telemetry.isRunning = false;
        telemetry.statusText = "COMPLETED";
        releaseMotorPins();

        String dirStr = (telemetry.direction > 0) ? "CW" : "CCW";
        logEvent("MOTION_COMPLETED", dirStr, telemetry.stepsPerDrop, telemetry.statusText);
        Serial.println("[OK] Putaran motor stepper selesai.");
      }
    }
  }

  unsigned long nowMillis = millis();
  if (nowMillis - lastEspNowBroadcast >= 2000) {
    lastEspNowBroadcast = nowMillis;
    outgoingEspNowTelem.uptimeMs = nowMillis;
    strncpy(outgoingEspNowTelem.status, telemetry.statusText.c_str(), sizeof(outgoingEspNowTelem.status));
    outgoingEspNowTelem.dropsCount = telemetry.totalDrops;
    outgoingEspNowTelem.remainingPayload = telemetry.remainingPayload;
    outgoingEspNowTelem.totalSteps = telemetry.totalSteps;

    uint8_t broadcastAddress[] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};
    esp_now_peer_info_t peerInfo = {};
    memcpy(peerInfo.peer_addr, broadcastAddress, 6);
    peerInfo.channel = 0;
    peerInfo.encrypt = false;
    if (!esp_now_is_peer_exist(broadcastAddress)) {
      esp_now_add_peer(&peerInfo);
    }
    esp_now_send(broadcastAddress, (uint8_t *) &outgoingEspNowTelem, sizeof(outgoingEspNowTelem));
  }

  if (!telemetry.isRunning) {
    delay(1);
  }
}
