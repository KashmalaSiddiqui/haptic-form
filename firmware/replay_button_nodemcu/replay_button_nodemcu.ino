// Replay button – NodeMCU (ESP8266)
// Wiring: button tab 1 -> D2 (GPIO4), button tab 2 -> G (GND). No resistor needed.
// Libraries: board "esp8266 by ESP8266 Community" (select NodeMCU 1.0 (ESP-12E Module)),
//            "WebSockets" by Markus Sattler.
// Built-in LED: ON = connected to the server, blinks once per press.

#include <ESP8266WiFi.h>
#include <WebSocketsClient.h>

// ---------- EDIT THESE ----------
const char* WIFI_SSID   = "YourHotspot";     // 2.4 GHz network (phone hotspot works)
const char* WIFI_PASS   = "YourPassword";
const char* SERVER_HOST = "192.168.43.10";   // laptop IP printed by `npm start`
const uint16_t SERVER_PORT = 8080;
const char* SESSION     = "LAB1";
const char* DEVICE_ID   = "nodemcu-01";
// --------------------------------

const int BUTTON_PIN = 4;   // D2
const int LED_PIN = 2;      // built-in LED, active LOW

WebSocketsClient ws;
bool connected = false;
uint32_t seq = 0, lastPress = 0;
int lastState = HIGH;

void ledOn(bool on) { digitalWrite(LED_PIN, on ? LOW : HIGH); }

void onEvent(WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_CONNECTED: {
      connected = true; ledOn(true);
      String hello = String("{\"type\":\"hello\",\"role\":\"device\",\"deviceId\":\"") + DEVICE_ID +
                     "\",\"session\":\"" + SESSION + "\"}";
      ws.sendTXT(hello);
      Serial.println("[ws] connected");
      break;
    }
    case WStype_DISCONNECTED:
      connected = false; ledOn(false);
      Serial.println("[ws] disconnected");
      break;
    case WStype_TEXT:
      Serial.printf("[ws] %s\n", payload);   // ack from server
      break;
    default: break;
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT); ledOn(false);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("[wifi] connecting");
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.print("\n[wifi] ip "); Serial.println(WiFi.localIP());

  ws.begin(SERVER_HOST, SERVER_PORT, "/");
  // Online relay instead (wss): ws.beginSSL("your-app.onrender.com", 443, "/");
  ws.onEvent(onEvent);
  ws.setReconnectInterval(2000);
  ws.enableHeartbeat(15000, 3000, 2);
}

void loop() {
  ws.loop();
  int s = digitalRead(BUTTON_PIN);
  if (s == LOW && lastState == HIGH && millis() - lastPress > 300) {   // press edge + debounce
    lastPress = millis();
    if (connected) {
      seq++;
      String msg = String("{\"type\":\"replay\",\"deviceId\":\"") + DEVICE_ID + "\",\"session\":\"" +
                   SESSION + "\",\"seq\":" + seq + "}";
      ws.sendTXT(msg);
      Serial.printf("[btn] pressed, sent replay #%u\n", seq);
      ledOn(false); delay(60); ledOn(true);   // blink = press sent
    } else {
      Serial.println("[btn] pressed, but not connected");
    }
  }
  lastState = s;
}
