from pathlib import Path

import joblib

MODEL_PATH = Path(__file__).resolve().parent / "fruit_quality_model.joblib"

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"AI model not found: {MODEL_PATH}")

model = joblib.load(MODEL_PATH)


def predict_fruit_quality(
    fruit: str,
    temperature: float,
    humidity: float,
    light: float,
    co2: float,
):
    features = {
        "Fruit": fruit.strip().capitalize(),
        "Temp": temperature,
        "Humid (%)": humidity,
        "Light (Fux)": light,
        "CO2 (pmm)": co2,
    }

    prediction = model.predict([features])[0]
    probabilities = model.predict_proba([features])[0]

    confidence = {
        str(label): round(float(probability) * 100, 2)
        for label, probability in zip(model.classes_, probabilities)
    }

    return {
        "prediction": str(prediction),
        "confidence": confidence,
        "model": "Random Forest",
    }
