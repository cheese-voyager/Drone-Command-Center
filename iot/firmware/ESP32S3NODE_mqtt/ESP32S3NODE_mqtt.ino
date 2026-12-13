// ESP32-S3 NODE (MQTT + ESP-NOW + Live Camera MJPEG Stream)
// Menerima perintah dari gateway lewat ESP-NOW atau langsung lewat MQTT:
// gerakkan stepper (CW/CCW) dan hidup-matikan kamera (CAM_ON/CAM_OFF).
// Kamera menyajikan live MJPEG stream di http://<IP_S3>:81/stream
// dan single JPEG capture di http://<IP_S3>:81/capture.

#include <WiFi.h>
#include <esp_now.h>
#include <Stepper.h>
#include <PubSubClient.h>
#include "esp_camera.h"
#include "esp_http_server.h"

// ---- WiFi & MQTT Configuration ----
const char* ssid        = "sudo ribut";       // HARUS router yang sama dengan gateway
const char* password    = "Luckiest2309";
const char* mqtt_server = "192.168.1.100"; // GANTI dengan IP laptop/broker MQTT
const int   mqtt_port   = 1883;
const char* mqtt_client_id = "esp32_s3_node";

// MQTT Topics (Endpoints untuk Backend & Logger)
const char* TOPIC_S3_STATUS   = "drone/s3/status";
const char* TOPIC_S3_CAMERA   = "drone/s3/camera";
const char* TOPIC_S3_CMD      = "drone/s3/cmd";

// GANTI dengan MAC address gateway ESP32 (lihat Serial Monitor gateway)
uint8_t gatewayMac[] = {0xEC, 0x64, 0xC9, 0x84, 0xF5, 0x88};

// ---- Format paket (sama persis dengan gateway) ----
enum Cmd : uint8_t { CMD_CW = 1, CMD_CCW = 2, CMD_CAM_ON = 3, CMD_CAM_OFF = 4 };
enum Status : uint8_t { ST_START = 0, ST_DONE = 1, ST_BUSY = 2, ST_ERROR = 3 };
typedef struct { uint8_t cmd; } CmdPacket;
typedef struct { uint8_t cmd; uint8_t status; } StatusPacket;

// ---- Stepper 28BYJ-48 + ULN2003 ----
// Pilih GPIO yang AMAN di S3 dan tidak bentrok dengan pin kamera board kamu.
#define IN1 1
#define IN2 2
#define IN3 42
#define IN4 41
const int stepsPerRevolution = 2048;
Stepper myStepper(stepsPerRevolution, IN1, IN3, IN2, IN4);

// ---- Pin Kamera ESP32-S3-EYE / WROOM-S3-CAM (sesuaikan dengan board) ----
#define PWDN_GPIO_NUM  -1
#define RESET_GPIO_NUM -1
#define XCLK_GPIO_NUM  15
#define SIOD_GPIO_NUM  4
#define SIOC_GPIO_NUM  5
#define Y9_GPIO_NUM    16
#define Y8_GPIO_NUM    17
#define Y7_GPIO_NUM    18
#define Y6_GPIO_NUM    12
#define Y5_GPIO_NUM    10
#define Y4_GPIO_NUM    8
#define Y3_GPIO_NUM    9
#define Y2_GPIO_NUM    11
#define VSYNC_GPIO_NUM 6
#define HREF_GPIO_NUM  7
#define PCLK_GPIO_NUM  13

// ---- State ----
volatile uint8_t pendingCmd = 0;   // diisi callback, dieksekusi di loop
volatile bool    busy = false;
bool cameraOn = false;
httpd_handle_t stream_httpd = NULL;

WiFiClient espClient;
PubSubClient mqttClient(espClient);
unsigned long lastMqttReconnect = 0;

// ---- Helper Nama ----
const char* cmdName(uint8_t c) {
  switch (c) {
    case CMD_CW: return "CW";
    case CMD_CCW: return "CCW";
    case CMD_CAM_ON: return "CAM_ON";
    case CMD_CAM_OFF: return "CAM_OFF";
  }
  return "UNKNOWN";
}

const char* statusName(uint8_t s) {
  switch (s) {
    case ST_START: return "START";
    case ST_DONE: return "DONE";
    case ST_BUSY: return "BUSY";
    case ST_ERROR: return "ERROR";
  }
  return "UNKNOWN";
}

// ---- HTTP MJPEG Stream & Capture Handlers (Port 81) ----
#define PART_BOUNDARY "123456789000000000000987654321"
static const char* _STREAM_CONTENT_TYPE = "multipart/x-mixed-replace;boundary=" PART_BOUNDARY;
static const char* _STREAM_BOUNDARY = "\r\n--" PART_BOUNDARY "\r\n";
static const char* _STREAM_PART = "Content-Type: image/jpeg\r\nContent-Length: %u\r\n\r\n";

static esp_err_t stream_handler(httpd_req_t *req) {
  camera_fb_t * fb = NULL;
  esp_err_t res = ESP_OK;
  size_t _jpg_buf_len = 0;
  uint8_t * _jpg_buf = NULL;
  char part_buf[64];

  res = httpd_resp_set_type(req, _STREAM_CONTENT_TYPE);
  if (res != ESP_OK) return res;

  while (cameraOn) {
    fb = esp_camera_fb_get();
    if (!fb) {
      Serial.println("Camera capture failed");
      res = ESP_FAIL;
    } else {
      if (fb->format != PIXFORMAT_JPEG) {
        bool jpeg_converted = frame2jpg(fb, 80, &_jpg_buf, &_jpg_buf_len);
        esp_camera_fb_return(fb);
        fb = NULL;
        if (!jpeg_converted) {
          Serial.println("JPEG compression failed");
          res = ESP_FAIL;
        }
      } else {
        _jpg_buf_len = fb->len;
        _jpg_buf = fb->buf;
      }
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
    if (res != ESP_OK) break;
  }
  return res;
}

static esp_err_t capture_handler(httpd_req_t *req) {
  if (!cameraOn) {
    httpd_resp_send_500(req);
    return ESP_FAIL;
  }
  camera_fb_t * fb = esp_camera_fb_get();
  if (!fb) {
    httpd_resp_send_500(req);
    return ESP_FAIL;
  }
  httpd_resp_set_type(req, "image/jpeg");
  httpd_resp_set_hdr(req, "Content-Disposition", "inline; filename=capture.jpg");
  esp_err_t res = httpd_resp_send(req, (const char *)fb->buf, fb->len);
  esp_camera_fb_return(fb);
  return res;
}

void startCameraServer() {
  httpd_config_t config = HTTPD_DEFAULT_CONFIG();
  config.server_port = 81;

  httpd_uri_t stream_uri = {
    .uri       = "/stream",
    .method    = HTTP_GET,
    .handler   = stream_handler,
    .user_ctx  = NULL
  };
  httpd_uri_t capture_uri = {
    .uri       = "/capture",
    .method    = HTTP_GET,
    .handler   = capture_handler,
    .user_ctx  = NULL
  };

  if (httpd_start(&stream_httpd, &config) == ESP_OK) {
    httpd_register_uri_handler(stream_httpd, &stream_uri);
    httpd_register_uri_handler(stream_httpd, &capture_uri);
  }
}

void stopCameraServer() {
  if (stream_httpd != NULL) {
    httpd_stop(stream_httpd);
    stream_httpd = NULL;
  }
}

bool cameraStart() {
  if (cameraOn) return true;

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
  config.frame_size = FRAMESIZE_VGA;
  config.jpeg_quality = 12;
  config.fb_count = psramFound() ? 2 : 1;
  config.grab_mode = CAMERA_GRAB_LATEST;

  esp_err_t err = esp_camera_init(&config);
  if (err != ESP_OK) {
    Serial.printf("Camera init failed with error 0x%x\n", err);
    return false;
  }

  cameraOn = true;
  startCameraServer();
  String ip = WiFi.localIP().toString();
  Serial.println("Kamera ON");
  Serial.println("Stream : http://" + ip + ":81/stream");
  Serial.println("Capture: http://" + ip + ":81/capture");

  if (mqttClient.connected()) {
    String payload = "{\"camera_on\":true,\"ip\":\"" + ip +
                     "\",\"stream_url\":\"http://" + ip + ":81/stream\"" +
                     ",\"capture_url\":\"http://" + ip + ":81/capture\"}";
    mqttClient.publish(TOPIC_S3_CAMERA, payload.c_str(), true);
  }
  return true;
}

void cameraStop() {
  if (!cameraOn) return;
  cameraOn = false;
  stopCameraServer();
  esp_camera_deinit();
  Serial.println("Kamera OFF");

  if (mqttClient.connected()) {
    String payload = "{\"camera_on\":false,\"ip\":\"" + WiFi.localIP().toString() + "\"}";
    mqttClient.publish(TOPIC_S3_CAMERA, payload.c_str(), true);
  }
}

void sendStatus(uint8_t cmd, uint8_t status) {
  StatusPacket p = {cmd, status};
  esp_now_send(gatewayMac, (uint8_t*)&p, sizeof(p));

  if (mqttClient.connected()) {
    String payload = String("{\"cmd\":\"") + cmdName(cmd) +
                     "\",\"status\":\"" + statusName(status) +
                     "\",\"camera_on\":" + (cameraOn ? "true" : "false") +
                     ",\"ip\":\"" + WiFi.localIP().toString() + "\"}";
    mqttClient.publish(TOPIC_S3_STATUS, payload.c_str());
  }
}

// Core ESP32 v3.x. Untuk core v2.x: (const uint8_t* mac, const uint8_t* data, int len)
void onNowRecv(const esp_now_recv_info_t* info, const uint8_t* data, int len) {
  if (len != sizeof(CmdPacket)) return;
  CmdPacket p;
  memcpy(&p, data, sizeof(p));
  if (busy || pendingCmd != 0) { sendStatus(p.cmd, ST_BUSY); return; }
  pendingCmd = p.cmd;
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  msg.trim();
  msg.toUpperCase();

  uint8_t cmd = 0;
  if (msg == "CW") cmd = CMD_CW;
  else if (msg == "CCW") cmd = CMD_CCW;
  else if (msg == "CAM_ON") cmd = CMD_CAM_ON;
  else if (msg == "CAM_OFF") cmd = CMD_CAM_OFF;

  if (cmd != 0 && !busy && pendingCmd == 0) {
    pendingCmd = cmd;
  }
}

void reconnectMqtt() {
  if (mqttClient.connected()) return;
  unsigned long now = millis();
  if (now - lastMqttReconnect < 5000) return;
  lastMqttReconnect = now;

  if (mqttClient.connect(mqtt_client_id)) {
    mqttClient.subscribe(TOPIC_S3_CMD);
    String ip = WiFi.localIP().toString();
    String payload = "{\"camera_on\":" + String(cameraOn ? "true" : "false") +
                     ",\"ip\":\"" + ip +
                     "\",\"stream_url\":\"http://" + ip + ":81/stream\"" +
                     ",\"capture_url\":\"http://" + ip + ":81/capture\"}";
    mqttClient.publish(TOPIC_S3_CAMERA, payload.c_str(), true);
  }
}

void setup() {
  Serial.begin(115200);
  myStepper.setSpeed(5);

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nIP S3 : " + WiFi.localIP().toString());
  Serial.println("MAC S3: " + WiFi.macAddress());
  Serial.printf("WiFi channel: %d\n", WiFi.channel());

  if (esp_now_init() != ESP_OK) { Serial.println("ESP-NOW init gagal"); return; }
  esp_now_register_recv_cb(onNowRecv);

  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, gatewayMac, 6);
  peer.channel = 0;
  peer.encrypt = false;
  if (esp_now_add_peer(&peer) != ESP_OK) Serial.println("Gagal add peer gateway");

  mqttClient.setServer(mqtt_server, mqtt_port);
  mqttClient.setCallback(onMqttMessage);
}

void loop() {
  reconnectMqtt();
  mqttClient.loop();

  uint8_t cmd = pendingCmd;
  if (cmd == 0) return;

  busy = true;
  sendStatus(cmd, ST_START);

  bool ok = true;
  switch (cmd) {
    case CMD_CW:
      Serial.println("clockwise");
      myStepper.step(stepsPerRevolution);
      break;
    case CMD_CCW:
      Serial.println("counterclockwise");
      myStepper.step(-stepsPerRevolution);
      break;
    case CMD_CAM_ON:
      ok = cameraStart();
      break;
    case CMD_CAM_OFF:
      cameraStop();
      break;
    default:
      ok = false;
  }

  sendStatus(cmd, ok ? ST_DONE : ST_ERROR);
  pendingCmd = 0;
  busy = false;
}
