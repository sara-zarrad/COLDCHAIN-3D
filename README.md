# COLDCHAIN-3D 🚚❄️
### Intelligent Cold-Chain Monitoring System for Sensitive Products

COLDCHAIN-3D is an IoT-based cold-chain monitoring platform designed to monitor temperature-sensitive products during transportation. It combines an ESP32 device, real-time data communication, a FastAPI backend, MongoDB storage, AI-based analytics, and an interactive React dashboard with a 3D digital twin of a refrigerated truck.

The system monitors temperature conditions, detects abnormal situations, calculates thermal risk levels, and provides visual alerts to help users supervise the transportation environment.

---

## ✨ Features

- **Real-time temperature monitoring:** Collects temperature readings using an ESP32 and DS18B20 sensor.
- **Local alerts:** Activates a buzzer when the temperature goes outside the safe range.
- **Cloud communication:** Sends sensor readings to Firebase Realtime Database.
- **Data persistence:** Stores historical readings in MongoDB.
- **REST API:** Uses FastAPI to manage sensor data, history, statistics, and predictions.
- **Thermal risk analysis:** Calculates a risk score based on temperature severity, breach duration, abnormal readings, and temperature trends.
- **Fruit quality classification:** Uses a Random Forest model to classify fruit quality from environmental parameters.
- **Interactive dashboard:** Displays current temperature, sensor status, alerts, history, and analytical results.
- **3D Digital Twin:** Provides an interactive 3D representation of a refrigerated truck.
- **Manual testing mode:** Allows users to enter temperatures manually and test different scenarios without the ESP32.

## 🏗️ System Architecture

The project is organized into the following layers:

1. **Hardware Layer:** ESP32 DevKit V1, DS18B20 temperature sensor, and buzzer.
2. **Communication Layer:** Wi-Fi and Firebase Realtime Database.
3. **Backend Layer:** FastAPI for API management, synchronization, and business logic.
4. **Database Layer:** MongoDB for storing sensor readings and system configuration.
5. **AI Layer:** Thermal risk assessment and Random Forest fruit quality classification.
6. **Frontend Layer:** React, TypeScript, and React Three Fiber for the dashboard and 3D visualization.

### Data Flow

ESP32 → Firebase Realtime Database → FastAPI → MongoDB → React Dashboard

The frontend communicates with the backend through REST API endpoints.

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Hardware | ESP32, DS18B20, Buzzer |
| Simulation | Wokwi |
| Communication | Wi-Fi, HTTP, Firebase RTDB |
| Backend | Python, FastAPI |
| Database | MongoDB |
| AI / Machine Learning | Python, scikit-learn, Random Forest |
| Frontend | React, TypeScript |
| 3D Visualization | Three.js, React Three Fiber |
| API Testing | Swagger UI |

## 📋 Requirements

Before running the project, install:

- Python 3.10 or later
- Node.js and npm
- MongoDB 7 or a compatible MongoDB installation
- A Firebase project with Realtime Database enabled
- Git
- A modern web browser

Wokwi is used to simulate the ESP32 hardware. A physical ESP32 can also be used if the firmware and network configuration are adapted to the device.

## 📥 Installation

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/COLDCHAIN-3D.git
cd COLDCHAIN-3D
```

Replace `YOUR_USERNAME` with your GitHub username.

### 2. Configure Firebase

Create or use a Firebase project and enable Realtime Database.

The project uses the following database URL:

```text
https://chaine-du-froid-default-rtdb.europe-west1.firebasedatabase.app
```

Configure the backend to use this URL. The ESP32 must also be configured with the appropriate Wi-Fi credentials and Firebase endpoint.

The sensor readings are transmitted to:

```text
/transport/readings
```

Make sure the Firebase database rules allow the intended communication. Do not use unrestricted database access in a production deployment.

### 3. Configure MongoDB

Start your MongoDB service locally.

The default development connection is:

```text
mongodb://localhost:27017
```

The database used by the application is:

```text
coldchain3d
```

The main collections are:

- `sensor_readings`: Stores temperature readings and related information.
- `sensor_control`: Stores the active operating mode and control information.

If your MongoDB connection is different, update the backend configuration.

## ⚙️ Running the Backend

Open a terminal and navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

On Linux or macOS:

```bash
source venv/bin/activate
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

Configure the backend settings, including Firebase and MongoDB connection details. Keep API keys and other secrets in environment variables or local configuration files that are excluded from Git.

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

If your FastAPI entry-point module has a different name or location, adapt the `app.main:app` import path to match your backend structure.

The backend should now be accessible at:

```text
http://127.0.0.1:8000
```

Open the interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### Main API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Checks backend availability |
| GET | `/api/status` | Returns general system status |
| POST | `/api/sensor/readings` | Receives sensor readings |
| GET | `/api/sensor/latest` | Retrieves the latest reading |
| GET | `/api/sensor/history` | Retrieves historical readings |
| GET | `/api/sensor/statistics` | Returns sensor statistics |
| POST | `/api/sensor/manual-readings` | Adds a manual temperature reading |
| POST | `/api/sensor/mode` | Changes the operating mode |
| POST | `/api/ai/predict` | Predicts fruit quality |
| GET | `/api/risk/predict` | Calculates thermal risk |

The direct sensor-reading endpoint requires an `X-API-Key` header.

## 💻 Running the Frontend

Open a second terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the dependencies:

```bash
npm install
```

Make sure the frontend API configuration points to the backend:

```text
http://localhost:8000
```

Start the React development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

The backend must be running while using the dashboard.

## 🔌 Running the ESP32 Simulation

The hardware part can be tested using Wokwi.

The simulated circuit contains:

- ESP32 DevKit V1
- DS18B20 temperature sensor
- 4.7 kΩ pull-up resistor
- Buzzer

### Wiring

| Component | ESP32 Pin |
|---|---|
| DS18B20 DATA | GPIO 4 |
| DS18B20 VDD | 3.3V |
| DS18B20 GND | GND |
| Buzzer Signal | GPIO 18 |
| Buzzer GND | GND |

The DS18B20 data line uses a 4.7 kΩ pull-up resistor connected between DATA and 3.3V.

### Simulation Steps

1. Open the ESP32 simulation in Wokwi.
2. Configure the Wi-Fi credentials and Firebase endpoint in the firmware.
3. Start the simulation.
4. Observe the temperature readings.
5. Change the simulated temperature to test different scenarios.
6. Verify that the buzzer activates outside the safe temperature range.
7. Check Firebase to confirm that readings are transmitted.

The configured safe temperature range is **2°C to 8°C**.

## 🤖 AI Modules

### 1. Thermal Risk Assessment

The thermal risk module uses a rule-based heuristic to evaluate the condition of the cold chain.

It considers:

- Temperature deviation from the safe range.
- Duration of continuous temperature breaches.
- Percentage of abnormal readings.
- Temperature trend.

The result is a score between 0 and 100.

| Risk Level | Score |
|---|---|
| LOW | Below 20 |
| MEDIUM | 20–39 |
| HIGH | 40–69 |
| CRITICAL | 70–100 |

If the sensor data becomes stale, the system can report the sensor as OFFLINE and the risk as UNKNOWN.

**Note:** This module is a rule-based risk assessment system, not a trained machine learning model or a calibrated probability of product spoilage.

### 2. Fruit Quality Classification

A separate Random Forest model is used to classify fruit quality.

The dataset contains 10,995 initial records and the following features:

- Fruit type
- Temperature
- Humidity
- Light intensity
- CO₂ level
- Quality class

After data cleaning and duplicate removal, 8,115 records were retained.

The reported test accuracy is **99.82%**.

The trained model is stored at:

```text
backend/app/services/fruit_quality_model.joblib
```

Model evaluation metrics are stored at:

```text
backend/reports/model_metrics.json
```

The model requires all its input features. The current ESP32 setup measures temperature only, so humidity, light, and CO₂ must be provided separately.

The reported accuracy is specific to the dataset and evaluation procedure and should not be interpreted as a guarantee of real-world performance.

## 🚚 3D Digital Twin

The project includes an interactive 3D refrigerated truck developed using React Three Fiber and Three.js.

The scene contains:

- Refrigerated truck compartment.
- Insulated walls and floor.
- Fruit crates and 3D fruit models.
- Refrigeration unit.
- Animated cooling fan.
- Temperature sensor representation.
- Dynamic status indicators.
- Visual airflow effects.

The 3D scene receives temperature and risk information from the React application.

The crate indicators reflect the overall transport status. They do not represent independent sensors inside each crate.

## 🧪 Testing the Application

The application can be tested in two modes.

### ESP32 Mode

1. Start MongoDB.
2. Start the FastAPI backend.
3. Run the ESP32 simulation or connect the physical device.
4. Verify that readings arrive in Firebase.
5. Check that the backend synchronizes readings to MongoDB.
6. Open the React dashboard.
7. Monitor temperature, sensor status, alerts, history, and risk.

### Manual Mode

1. Start MongoDB, the backend, and the frontend.
2. Select MANUAL mode in the application.
3. Enter a temperature.
4. Apply the temperature.
5. Observe the updated status and thermal risk.
6. Test normal and abnormal values.

Example scenarios:

| Temperature | Expected thermal condition |
|---|---|
| 5°C | SAFE |
| 6.5°C | SAFE |
| 15°C | TOO HOT |
| 51.13°C | TOO HOT / potentially CRITICAL depending on duration |

The risk score depends on the recent measurement history and duration of the temperature breach, not only on the latest reading.

## ⚠️ Current Limitations

- The current ESP32 setup measures temperature only.
- GPS coordinates and the displayed route are simulated.
- Humidity, light intensity, and CO₂ are not currently measured by physical sensors.
- The thermal risk score is rule-based.
- The fruit quality model requires additional environmental inputs.
- The prototype requires further real-world testing before operational deployment.

## 🔐 Security Notes

Before publishing or deploying the project:

- Never commit Firebase secrets, API keys, Wi-Fi passwords, or private credentials.
- Exclude `.env` files and local configuration containing secrets.
- Do not commit Python virtual environments or `node_modules`.
- Configure Firebase security rules appropriately.
- Use HTTPS and secure authentication for production deployments.
- Keep backend API keys out of frontend code.

## 👩‍💻 Author

**Sara Zarrad**  
Engineering Student – Computer Science, Networks and Multimedia (IRM)  
Polytech International

Academic Year: 2026–2027

---

## 📄 License

No license has been specified for this repository yet.
