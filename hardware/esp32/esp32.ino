
#include <Arduino.h>
#include <DallasTemperature.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

// ==============================
// WIFI CONFIGURATION
// ==============================

#define WIFI_SSID "Wokwi-GUEST"
#define WIFI_PASSWORD ""
#define WIFI_CHANNEL 6

// ==============================
// HARDWARE CONFIGURATION
// ==============================

#define ONE_WIRE_BUS 4
#define BUZZER_PIN 18

// ==============================
// TEMPERATURE LIMITS
// ==============================

#define MIN_TEMP 2.0
#define MAX_TEMP 8.0

// ==============================
// FIREBASE CONFIGURATION
// ==============================

const char *FIREBASE_URL =
    "https://chaine-du-froid-default-rtdb.europe-west1.firebasedatabase.app/"
    "transport/readings.json";

// ==============================
// SENSOR INITIALIZATION
// ==============================

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);

unsigned long lastReading = 0;
const unsigned long READING_INTERVAL = 2000;

// ==============================
// BUZZER FUNCTIONS
// ==============================

#define BUZZER_CHANNEL 0
#define BUZZER_FREQUENCY 2000
#define BUZZER_RESOLUTION 8

void initBuzzer() {
  ledcSetup(BUZZER_CHANNEL, BUZZER_FREQUENCY, BUZZER_RESOLUTION);
  ledcAttachPin(BUZZER_PIN, BUZZER_CHANNEL);
  ledcWrite(BUZZER_CHANNEL, 0);
}

void buzzerOn() { ledcWriteTone(BUZZER_CHANNEL, BUZZER_FREQUENCY); }

void buzzerOff() { ledcWriteTone(BUZZER_CHANNEL, 0); }

// ==============================
// WIFI CONNECTION
// ==============================

void connectWiFi() {
  Serial.println();
  Serial.println("Connecting to Wokwi Wi-Fi...");

  WiFi.mode(WIFI_STA);
  WiFi.disconnect(true);
  delay(1000);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD, WIFI_CHANNEL);

  int attempts = 0;

  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(1000);
    Serial.print(".");
    attempts++;
  }

  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("Wi-Fi connected!");
    Serial.print("ESP32 IP address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("ERROR: Wi-Fi connection failed!");
    Serial.print("Wi-Fi status code: ");
    Serial.println(WiFi.status());
  }
}

// ==============================
// FIREBASE DATA TRANSMISSION
// ==============================

void sendToFirebase(float temperature) {

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Wi-Fi disconnected. Reconnecting...");

    connectWiFi();

    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("Reading not sent.");
      return;
    }
  }

  WiFiClientSecure client;

  // Development setting for Wokwi
  client.setInsecure();

  HTTPClient http;
  http.setTimeout(10000);

  if (!http.begin(client, FIREBASE_URL)) {
    Serial.println("Firebase connection failed.");
    return;
  }

  http.addHeader("Content-Type", "application/json");

  bool outOfRange = (temperature < MIN_TEMP || temperature > MAX_TEMP);

  String payload = "{";

  payload += "\"device_id\":\"ESP32_COLDCHAIN_01\",";
  payload += "\"temperature\":" + String(temperature, 2) + ",";
  payload += "\"sensor_status\":\"connected\",";
  payload += "\"source\":\"Wokwi ESP32\",";
  payload += "\"out_of_range\":";
  payload += outOfRange ? "true" : "false";

  payload += "}";

  Serial.println("Sending data to Firebase...");

  int responseCode = http.POST(payload);

  Serial.print("Firebase HTTP response: ");
  Serial.println(responseCode);

  if (responseCode > 0) {
    Serial.println("Firebase response:");
    Serial.println(http.getString());
  } else {
    Serial.print("Firebase error: ");
    Serial.println(http.errorToString(responseCode));
  }

  http.end();
}

// ==============================
// ESP32 SETUP
// ==============================

void setup() {

  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("==============================");
  Serial.println(" COLDCHAIN-3D ESP32 SYSTEM");
  Serial.println("==============================");

  // Initialize buzzer PWM
  initBuzzer();

  Serial.println("Buzzer initialized.");

  // Initialize DS18B20
  sensors.begin();

  Serial.print("Detected sensors: ");
  Serial.println(sensors.getDeviceCount());

  if (sensors.getDeviceCount() == 0) {
    Serial.println("ERROR: No DS18B20 sensor detected!");
    return;
  }

  Serial.println("Temperature sensor initialized.");

  // Connect to Wi-Fi
  connectWiFi();
}

// ==============================
// MAIN LOOP
// ==============================

void loop() {

  if (millis() - lastReading >= READING_INTERVAL) {

    lastReading = millis();

    // Check Wi-Fi
    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("Wi-Fi disconnected!");
    }

    // Read temperature
    sensors.requestTemperatures();

    float temperature = sensors.getTempCByIndex(0);

    if (temperature == DEVICE_DISCONNECTED_C) {

      Serial.println("ERROR: DS18B20 disconnected!");

      buzzerOff();

      return;
    }

    Serial.println();
    Serial.print("Temperature: ");
    Serial.print(temperature);
    Serial.println(" °C");

    // ==========================
    // TEMPERATURE MONITORING
    // ==========================

    if (temperature < MIN_TEMP) {

      Serial.println("ALERT: TEMPERATURE TOO LOW!");

      buzzerOn();

    } else if (temperature > MAX_TEMP) {

      Serial.println("ALERT: TEMPERATURE TOO HIGH!");

      buzzerOn();

    } else {

      Serial.println("STATUS: SAFE");

      buzzerOff();
    }

    // ==========================
    // SEND DATA TO FIREBASE
    // ==========================

    sendToFirebase(temperature);

    Serial.println("------------------------------");
  }
}
