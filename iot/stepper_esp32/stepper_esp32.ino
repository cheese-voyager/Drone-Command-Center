#include <WiFi.h>
#include <esp_now.h>
#include <esp_task_wdt.h>
#include <LittleFS.h>
#include <Preferences.h>
#include "Arduino.h"
#include "esp_http_server.h"

// ============================================================================
// 1. KONFIGURASI HARDWARE WATCHDOG TIMER (WDT)
// ============================================================================
#define WDT_TIMEOUT_SECONDS 8

// ============================================================================
// 2. KONFIGURASI PIN MOTOR STEPPER 28BYJ-48 (ULN2003 DRIVER - ESP32 BIASA)
// ============================================================================
// Menggunakan pin GPIO standar ESP32 DevKit sesuai pengkabelan awal
#define PIN_IN1 21
#define PIN_IN2 19
#define PIN_IN3 18
#define PIN_IN4 5

const int DEFAULT_STEPS_PER_REV = 2048;

// Urutan eksitasi 4-fase (IN1, IN2, IN3, IN4) yang setara dengan Stepper(2048, IN1, IN3, IN2, IN4)
const int STEP_SEQUENCE[4][4] = {
  {HIGH, HIGH, LOW,  LOW },
  {LOW,  HIGH, HIGH, LOW },
  {LOW,  LOW,  HIGH, HIGH},
  {HIGH, LOW,  LOW,  HIGH}
};

// ============================================================================
// 3. KONFIGURASI JARINGAN WI-FI DINAMIS (DISIMPAN DI NVS PREFERENCES)
// ============================================================================
Preferences preferences;
String wifiSSID = "sudo ribut";
String wifiPass = "Luckiest2309";
const char* AP_SSID   = "ESP32-Drone-Dropper-AP";
const char* AP_PASS   = "12345678";

// ============================================================================
// 4. STRUKTUR PROTOKOL ESP-NOW (PRASYARAT MATA KULIAH PEMROGRAMAN IOT)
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
// 5. VARIABEL TELEMETRI DAN STATUS SISTEM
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

httpd_handle_t api_httpd = NULL;

// ============================================================================
// PROTOTIPE FUNGSI
// ============================================================================
void initFileSystem();
void logEvent(const String& eventType, const String& dirStr, long steps, const String& status);
void updateStepInterval();
void releaseMotorPins();
void executeSingleStep(int dir);
void startMotion(int dir, long steps, const String& eventType);
void stopMotion();
String getTelemetryJson();
void initEspNow();
void onEspNowDataRecv(const uint8_t * mac, const uint8_t *incomingData, int len);
void startApiServer();
void processSerialInput();

// ============================================================================
// IMPLEMENTASI MOTOR STEPPER (NON-BLOCKING)
// ============================================================================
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

// ============================================================================
// LOGGING FLASH INTERNAL (LITTLEFS)
// ============================================================================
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

// ============================================================================
// FORMAT JSON STATUS TELEMETRI
// ============================================================================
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
  json += "\"camera_active\":false,";
  json += "\"espnow_active\":true,";
  json += "\"wdt_active\":true";
  json += "}";
  return json;
}

// ============================================================================
// PROTOKOL ESP-NOW
// ============================================================================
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

// ============================================================================
// HANDLER HTTP SERVER REST API & DASHBOARD WEB
// ============================================================================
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
    if (stepsVal > 0 && cmd == "SET_CONFIG") {
      telemetry.stepsPerDrop = stepsVal;
    }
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
  } else if (cmd == "SET_CONFIG") {
    logEvent("UPDATE_CONFIG", "NONE", telemetry.stepsPerDrop, "IDLE");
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
  const char* html = "<!DOCTYPE html><html><head><title>ESP32 Stepper Dropper</title>"
    "<meta name='viewport' content='width=device-width,initial-scale=1'>"
    "<style>body{background:#0f172a;color:#f8fafc;font-family:sans-serif;text-align:center;padding:20px;margin:0}"
    "button{padding:14px 20px;margin:8px;font-size:15px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;color:white}"
    ".btn-drop{background:#10b981}.btn-cw{background:#0284c7}.btn-ccw{background:#6366f1}.btn-stop{background:#ef4444}"
    "input{padding:10px;margin:5px;border-radius:6px;border:none}</style></head><body>"
    "<h2>🌱 ESP32 Stepper Dropper Logger</h2>"
    "<p>Kontrol Penjatuhan Benih, Watchdog Timer, dan ESP-NOW Aktif</p><br>"
    "<button class='btn-drop' onclick=\"fetch('/api/control?cmd=DROP',{method:'POST'})\">🌱 DROP 1 BENIH</button>"
    "<button class='btn-cw' onclick=\"fetch('/api/control?cmd=CW',{method:'POST'})\">↻ PUTAR CW</button>"
    "<button class='btn-ccw' onclick=\"fetch('/api/control?cmd=CCW',{method:'POST'})\">↺ PUTAR CCW</button>"
    "<button class='btn-stop' onclick=\"fetch('/api/control?cmd=STOP',{method:'POST'})\">⏹ STOP</button>"
    "<hr style='border-color:#334155;margin:20px 0'><h3>Pengaturan Wi-Fi</h3>"
    "<input id='s' placeholder='SSID Wi-Fi'><input id='p' type='password' placeholder='Password Wi-Fi'>"
    "<button style='background:#475569' onclick=\"fetch('/api/control?cmd=SET_WIFI&ssid='+encodeURIComponent(s.value)+'&pass='+encodeURIComponent(p.value),{method:'POST'})\">Simpan Wi-Fi</button>"
    "</body></html>";
  httpd_resp_set_type(req, "text/html");
  return httpd_resp_send(req, html, HTTPD_RESP_USE_STRLEN);
}

void startApiServer() {
  httpd_config_t config = HTTPD_DEFAULT_CONFIG();
  config.server_port = 80;

  httpd_uri_t index_uri = { .uri = "/", .method = HTTP_GET, .handler = index_handler, .user_ctx = NULL };
  httpd_uri_t status_uri = { .uri = "/api/status", .method = HTTP_GET, .handler = status_handler, .user_ctx = NULL };
  httpd_uri_t control_uri = { .uri = "/api/control", .method = HTTP_POST, .handler = control_handler, .user_ctx = NULL };
  httpd_uri_t download_uri = { .uri = "/api/download_log", .method = HTTP_GET, .handler = download_log_handler, .user_ctx = NULL };
  httpd_uri_t clear_uri = { .uri = "/api/clear_log", .method = HTTP_POST, .handler = clear_log_handler, .user_ctx = NULL };

  if (httpd_start(&api_httpd, &config) == ESP_OK) {
    httpd_register_uri_handler(api_httpd, &index_uri);
    httpd_register_uri_handler(api_httpd, &status_uri);
    httpd_register_uri_handler(api_httpd, &control_uri);
    httpd_register_uri_handler(api_httpd, &download_uri);
    httpd_register_uri_handler(api_httpd, &clear_uri);
    Serial.println("[OK] HTTP Server & REST API aktif pada port 80.");
  }
}

// ============================================================================
// PENANGANAN INPUT PERINTAH VIA SERIAL PORT (USB)
// ============================================================================
void processSerialInput() {
  if (Serial.available() > 0) {
    String input = Serial.readStringUntil('\n');
    input.trim();
    if (input.length() == 0) return;

    if (input.equalsIgnoreCase("DROP")) {
      if (telemetry.remainingPayload > 0) {
        telemetry.totalDrops++;
        telemetry.remainingPayload--;
        startMotion(1, telemetry.stepsPerDrop, "DROP");
      }
    } else if (input.startsWith("CW")) {
      long steps = telemetry.stepsPerDrop;
      int spaceIdx = input.indexOf(' ');
      if (spaceIdx > 0) steps = input.substring(spaceIdx + 1).toInt();
      startMotion(1, steps, "ROTATE_CW");
    } else if (input.startsWith("CCW")) {
      long steps = telemetry.stepsPerDrop;
      int spaceIdx = input.indexOf(' ');
      if (spaceIdx > 0) steps = input.substring(spaceIdx + 1).toInt();
      startMotion(-1, steps, "ROTATE_CCW");
    } else if (input.equalsIgnoreCase("STOP")) {
      stopMotion();
    } else if (input.equalsIgnoreCase("STATUS")) {
      Serial.println(getTelemetryJson());
    } else if (input.equalsIgnoreCase("RESET")) {
      telemetry.totalDrops = 0;
      telemetry.totalSteps = 0;
      logEvent("RESET_COUNTER", "NONE", 0, "IDLE");
    } else if (input.startsWith("WIFI ")) {
      int firstSpace = input.indexOf(' ');
      int secondSpace = input.indexOf(' ', firstSpace + 1);
      if (secondSpace > firstSpace) {
        String newSsid = input.substring(firstSpace + 1, secondSpace);
        String newPass = input.substring(secondSpace + 1);
        preferences.begin("wifi_cfg", false);
        preferences.putString("ssid", newSsid);
        preferences.putString("pass", newPass);
        preferences.end();
        Serial.println("[OK] Kredensial Wi-Fi disimpan! Merestart ESP32...");
        delay(500);
        ESP.restart();
      }
    }
  }
}

// ============================================================================
// SETUP & LOOP
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(100);
  Serial.println("\n[BOOT] Memulai Booting ESP32 Stepper Dropper (Non-Cam)...");

  pinMode(PIN_IN1, OUTPUT);
  pinMode(PIN_IN2, OUTPUT);
  pinMode(PIN_IN3, OUTPUT);
  pinMode(PIN_IN4, OUTPUT);
  releaseMotorPins();

  initFileSystem();
  updateStepInterval();

  WiFi.mode(WIFI_AP_STA);
  preferences.begin("wifi_cfg", true);
  wifiSSID = preferences.getString("ssid", "sudo ribut");
  wifiPass = preferences.getString("pass", "Luckiest2309");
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
    Serial.print("[INFO] Alamat IP ESP32: ");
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
  startApiServer();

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
  Serial.println("[READY] ESP32 Stepper Dropper Siap Beroperasi.");
}

void loop() {
  esp_task_wdt_reset();
  processSerialInput();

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