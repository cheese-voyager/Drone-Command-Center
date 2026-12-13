// ESP32 GATEWAY (MQTT + WebSocket + ESP-NOW)
// Laptop/Backend --(MQTT / WebSocket)--> ESP32 --(ESP-NOW)--> ESP32-S3
// Perintah: CW, CCW, CAM_ON, CAM_OFF
// Status dari S3 diteruskan balik ke WebSocket dan MQTT endpoint.

#include <WiFi.h>
#include <esp_now.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebServer.h>
#include <PubSubClient.h>

// ---- WiFi & MQTT Configuration ----
const char* ssid        = "sudo ribut";
const char* password    = "Luckiest2309";
const char* mqtt_server = "192.168.83.43"; // GANTI dengan IP laptop/broker MQTT
const int   mqtt_port   = 1883;
const char* mqtt_client_id = "esp32_gateway";

// MQTT Topics (Endpoints untuk Backend & Logger)
const char* TOPIC_GW_CMD     = "drone/gateway/cmd";
const char* TOPIC_GW_STATUS  = "drone/gateway/status";
const char* TOPIC_S3_STATUS  = "drone/s3/status";
const char* TOPIC_DROP_EVENT = "drone/drop/event";

// GANTI dengan MAC address ESP32-S3 (lihat Serial Monitor S3 saat boot)
uint8_t s3Mac[] = {0x28, 0x84, 0x85, 0x58, 0xCC, 0x5C};

// ---- Format paket ESP-NOW (HARUS sama di kedua sisi) ----
enum Cmd : uint8_t { CMD_CW = 1, CMD_CCW = 2, CMD_CAM_ON = 3, CMD_CAM_OFF = 4 };
enum Status : uint8_t { ST_START = 0, ST_DONE = 1, ST_BUSY = 2, ST_ERROR = 3 };

typedef struct { uint8_t cmd; } CmdPacket;
typedef struct { uint8_t cmd; uint8_t status; } StatusPacket;

AsyncWebServer server(80);
AsyncWebSocket ws("/ws");

WiFiClient espClient;
PubSubClient mqttClient(espClient);
unsigned long lastMqttReconnect = 0;

// ---- Halaman web kontrol (disajikan oleh gateway di http://<ip>/) ----
const char index_html[] PROGMEM = R"rawliteral(
<!DOCTYPE HTML>
<html>
<head>
  <title>Kontrol ESP32-S3</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: Arial, sans-serif; text-align: center; margin-top: 40px; background: #f4f4f9; }
    h1 { color: #333; }
    button { padding: 15px 28px; font-size: 18px; margin: 8px; cursor: pointer;
             border: none; border-radius: 8px; color: white; transition: 0.2s; }
    .cw { background: #28a745; } .ccw { background: #007bff; }
    .on { background: #fd7e14; } .off { background: #6c757d; }
    button:hover { opacity: 0.85; }
    #status { margin: 16px; font-weight: bold; color: #555; }
    #log { width: 90%; max-width: 480px; height: 180px; margin: 0 auto; padding: 8px;
           overflow-y: auto; text-align: left; background: #fff; border-radius: 8px;
           font-family: monospace; font-size: 13px; }
  </style>
</head>
<body>
  <h1>Kontrol Stepper &amp; Kamera (S3)</h1>
  <div>
    <button class="cw" onclick="sendCmd('CW')">Clockwise (1 Rev)</button>
    <button class="ccw" onclick="sendCmd('CCW')">Counter-Clockwise (1 Rev)</button>
  </div>
  <div>
    <button class="on" onclick="sendCmd('CAM_ON')">Kamera ON</button>
    <button class="off" onclick="sendCmd('CAM_OFF')">Kamera OFF</button>
  </div>
  <p id="status">Connecting to WebSocket...</p>
  <div id="log"></div>

  <script>
    var gateway = `ws://${window.location.hostname}/ws`;
    var websocket;
    window.addEventListener('load', initWebSocket);

    function addLog(t) {
      var l = document.getElementById('log');
      l.innerHTML += t + '<br>';
      l.scrollTop = l.scrollHeight;
    }
    function initWebSocket() {
      websocket = new WebSocket(gateway);
      websocket.onopen = () => { document.getElementById('status').innerText = 'Connected'; };
      websocket.onclose = () => {
        document.getElementById('status').innerText = 'Disconnected. Reconnecting...';
        setTimeout(initWebSocket, 2000);
      };
      websocket.onmessage = (e) => {
        document.getElementById('status').innerText = e.data;
        addLog(e.data);
      };
    }
    function sendCmd(cmd) {
      if (websocket.readyState !== 1) return;
      websocket.send(cmd);
      addLog('> ' + cmd);
    }
  </script>
</body>
</html>
)rawliteral";

// status dari S3 (diisi di callback ESP-NOW, dikirim ke WS & MQTT dari loop)
volatile bool    hasStatus = false;
volatile uint8_t lastCmd = 0, lastStatus = 0;

const char* cmdName(uint8_t c) {
  switch (c) {
    case CMD_CW: return "CW";
    case CMD_CCW: return "CCW";
    case CMD_CAM_ON: return "CAM_ON";
    case CMD_CAM_OFF: return "CAM_OFF";
  }
  return "?";
}
const char* statusName(uint8_t s) {
  switch (s) {
    case ST_START: return "START";
    case ST_DONE: return "DONE";
    case ST_BUSY: return "BUSY";
    case ST_ERROR: return "ERROR";
  }
  return "?";
}

uint8_t parseCmd(String msg) {
  msg.trim();
  msg.toUpperCase();
  if (msg == "CW" || msg.indexOf("\"CW\"") >= 0) return CMD_CW;
  if (msg == "CCW" || msg.indexOf("\"CCW\"") >= 0) return CMD_CCW;
  if (msg == "CAM_ON" || msg.indexOf("\"CAM_ON\"") >= 0) return CMD_CAM_ON;
  if (msg == "CAM_OFF" || msg.indexOf("\"CAM_OFF\"") >= 0) return CMD_CAM_OFF;
  return 0;
}

// ---- ESP-NOW (core ESP32 v3.x) ----
void onNowRecv(const esp_now_recv_info_t* info, const uint8_t* data, int len) {
  if (len != sizeof(StatusPacket)) return;
  StatusPacket p;
  memcpy(&p, data, sizeof(p));
  lastCmd = p.cmd;
  lastStatus = p.status;
  hasStatus = true;
}

bool sendToS3(uint8_t cmd) {
  CmdPacket p = {cmd};
  return esp_now_send(s3Mac, (uint8_t*)&p, sizeof(p)) == ESP_OK;
}

void onWsEvent(AsyncWebSocket* s, AsyncWebSocketClient* c, AwsEventType type,
               void* arg, uint8_t* data, size_t len) {
  if (type != WS_EVT_DATA) return;
  AwsFrameInfo* info = (AwsFrameInfo*)arg;
  if (!(info->final && info->index == 0 && info->len == len && info->opcode == WS_TEXT)) return;

  String msg;
  for (size_t i = 0; i < len; i++) msg += (char)data[i];
  uint8_t cmd = parseCmd(msg);

  if (cmd == 0) { c->text("ERROR: perintah tidak dikenal"); return; }

  if (sendToS3(cmd)) c->text("Terkirim ke S3: " + String(cmdName(cmd)));
  else c->text("ERROR: gagal kirim ESP-NOW");
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  uint8_t cmd = parseCmd(msg);
  if (cmd == 0) return;

  bool ok = sendToS3(cmd);
  if (mqttClient.connected()) {
    String ack = String("{\"cmd\":\"") + cmdName(cmd) + "\",\"espnow_sent\":" + (ok ? "true" : "false") + "}";
    mqttClient.publish(TOPIC_GW_STATUS, ack.c_str());
  }
}

void reconnectMqtt() {
  if (mqttClient.connected()) return;
  unsigned long now = millis();
  if (now - lastMqttReconnect < 5000) return;
  lastMqttReconnect = now;

  if (mqttClient.connect(mqtt_client_id)) {
    mqttClient.subscribe(TOPIC_GW_CMD);
    String onlinePayload = "{\"online\":true,\"ip\":\"" + WiFi.localIP().toString() +
                           "\",\"mac\":\"" + WiFi.macAddress() + "\"}";
    mqttClient.publish(TOPIC_GW_STATUS, onlinePayload.c_str(), true);
  }
}

void setup() {
  Serial.begin(115200);
  delay(1500); // Tunggu USB CDC siap

  WiFi.mode(WIFI_STA);
  Serial.println("\nMAC Gateway: " + WiFi.macAddress());
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.println("\nIP Gateway : " + WiFi.localIP().toString());
  Serial.printf("WiFi channel: %d\n", WiFi.channel());

  if (esp_now_init() != ESP_OK) { Serial.println("ESP-NOW init gagal"); return; }
  esp_now_register_recv_cb(onNowRecv);

  esp_now_peer_info_t peer = {};
  memcpy(peer.peer_addr, s3Mac, 6);
  peer.channel = 0;      // 0 = ikut channel WiFi saat ini (S3 harus di router yang sama)
  peer.encrypt = false;
  if (esp_now_add_peer(&peer) != ESP_OK) Serial.println("Gagal add peer S3");

  ws.onEvent(onWsEvent);
  server.addHandler(&ws);
  server.on("/", HTTP_GET, [](AsyncWebServerRequest* r) {
    r->send_P(200, "text/html", index_html);
  });
  server.begin();

  mqttClient.setServer(mqtt_server, mqtt_port);
  mqttClient.setCallback(onMqttMessage);
}

void loop() {
  ws.cleanupClients();
  reconnectMqtt();
  mqttClient.loop();

  if (hasStatus) {
    hasStatus = false;
    String cStr = cmdName(lastCmd);
    String sStr = statusName(lastStatus);
    ws.textAll("S3 -> " + cStr + " : " + sStr);

    if (mqttClient.connected()) {
      String payload = "{\"cmd\":\"" + cStr + "\",\"status\":\"" + sStr + "\",\"source\":\"espnow\"}";
      mqttClient.publish(TOPIC_S3_STATUS, payload.c_str());

      if ((lastCmd == CMD_CW || lastCmd == CMD_CCW) && lastStatus == ST_DONE) {
        String dropPayload = "{\"event\":\"drop_test\",\"cmd\":\"" + cStr + "\",\"status\":\"DONE\"}";
        mqttClient.publish(TOPIC_DROP_EVENT, dropPayload.c_str());
      }
    }
  }
}
