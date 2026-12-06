# COLDCHAIN-3D
### Smart Cold Chain Monitoring System for Sensitive Products

COLDCHAIN-3D is an IoT and AI-based solution designed to monitor temperature-sensitive products during transportation.

The system combines an ESP32, a DS18B20 temperature sensor, Firebase, MongoDB, a FastAPI backend, AI-based analysis, and a 3D digital twin dashboard.

## Features

- Real-time temperature monitoring.
- Temperature safety range monitoring (2°C to 8°C).
- Automatic buzzer alerts when the temperature exceeds the safe range.
- Firebase Realtime Database communication.
- MongoDB historical data storage.
- FastAPI REST API.
- Cold-chain risk assessment.
- AI-based fruit quality classification using a Random Forest model.
- Interactive React dashboard.
- 3D refrigerated truck digital twin.
- Simulated GPS route visualization.

## Technologies

| Component | Technologies |
|---|---|
| Hardware | ESP32, DS18B20, Buzzer |
| Simulation | Wokwi |
| Database | Firebase Realtime Database, MongoDB |
| Backend | Python, FastAPI |
| AI | Scikit-learn, Random Forest |
| Frontend | React, TypeScript |
| 3D Visualization | Three.js, React Three Fiber |
| API Testing | Swagger UI |

## System Architecture

1. **IoT Layer:** ESP32 reads temperature data from the DS18B20 sensor.
2. **Communication Layer:** Temperature readings are transmitted to Firebase.
3. **Backend Layer:** FastAPI retrieves and processes sensor data and stores historical readings in MongoDB.
4. **AI Layer:** The system evaluates cold-chain risks and classifies fruit quality.
5. **Frontend Layer:** React displays real-time monitoring, alerts, history, AI results, and the 3D digital twin.

## Requirements

- Python 3.10 or higher
- Node.js and npm
- MongoDB 7
- Firebase Realtime Database
- Arduino IDE or Wokwi for ESP32 simulation

## Installation and Execution

### 1. Clone the repository

```bash
git clone https://github.com/sara-zarrad/COLDCHAIN-3D.git
cd COLDCHAIN-3D
```

### 2. Start MongoDB

Make sure MongoDB is running locally on:

```text
mongodb://localhost:27017
```

You can use MongoDB locally or run it with Docker:

```bash
docker run -d --name coldchain-mongodb -p 27017:27017 mongo:7
```

### 3. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

On Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the Firebase connection and other environment variables required by the backend.

Start the FastAPI server (adjust the module path if your entry-point file is different):

```bash
uvicorn app.main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

Swagger documentation:

```text
http://127.0.0.1:8000/docs
```

### 4. Configure and Start the Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your terminal.

Configure the frontend API URL to point to:

```text
http://localhost:8000
```

### 5. Run the ESP32 Simulation

1. Open the ESP32 project in Wokwi.
2. Configure the Wi-Fi connection.
3. Configure the Firebase Realtime Database URL.
4. Start the simulation.
5. Verify that temperature readings are sent to Firebase.
6. Check that the buzzer activates when the temperature is outside the 2°C–8°C range.

## AI Modules

### Cold-Chain Risk Assessment

A rule-based risk assessment module analyzes temperature readings over a rolling time window. It considers temperature severity, breach duration, abnormal readings, and temperature trends.

### Fruit Quality Classification

A Random Forest model trained on a fruit-quality dataset predicts the quality class using environmental parameters such as temperature, humidity, light, CO2, and fruit type.

**Note:** The ESP32 currently measures temperature only. Other environmental inputs for fruit quality classification must be provided separately.

## Important Notes

- GPS visualization is simulated.
- The cold-chain risk score is a rule-based assessment, not a trained machine-learning prediction.
- Firebase credentials and API keys must be configured locally and must never be committed to GitHub.
- Do not upload virtual environments, `node_modules`, database files, or sensitive configuration files.

## Author

**Sara Zarrad**  
Engineering Student – Computer Science, Networks and Multimedia  
Polytech International

## Academic Year

2026–2027
