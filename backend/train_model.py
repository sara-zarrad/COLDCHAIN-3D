import csv
import json
from pathlib import Path

import joblib
from sklearn.feature_extraction import DictVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)

ROOT = Path(__file__).parent
DATASET = ROOT / "data" / "processed" / "Dataset_cleaned.csv"
OUTPUT = ROOT / "app" / "services"
REPORTS = ROOT / "reports"

OUTPUT.mkdir(parents=True, exist_ok=True)
REPORTS.mkdir(parents=True, exist_ok=True)

NUMERIC = ["Temp", "Humid (%)", "Light (Fux)", "CO2 (pmm)"]

X = []
y = []

with DATASET.open("r", encoding="utf-8-sig", newline="") as file:
    reader = csv.DictReader(file)

    for row in reader:
        features = {"Fruit": row["Fruit"].strip().capitalize()}

        for column in NUMERIC:
            features[column] = float(row[column])

        X.append(features)
        y.append(row["Class"].strip().capitalize())

if not X:
    raise ValueError("The cleaned dataset is empty.")

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

model = Pipeline([
    ("vectorizer", DictVectorizer()),
    ("classifier", RandomForestClassifier(
        n_estimators=300,
        random_state=42,
        class_weight="balanced",
        n_jobs=-1
    ))
])

print("Training Random Forest...")
print("Training records:", len(X_train))
print("Testing records:", len(X_test))

model.fit(X_train, y_train)
predictions = model.predict(X_test)

accuracy = accuracy_score(y_test, predictions)
report = classification_report(
    y_test,
    predictions,
    output_dict=True,
    zero_division=0
)
matrix = confusion_matrix(
    y_test,
    predictions,
    labels=["Bad", "Good"]
)

print("\nAccuracy:", round(accuracy * 100, 2), "%")
print("\nClassification report:")
print(classification_report(y_test, predictions, zero_division=0))
print("Confusion matrix (Bad, Good):")
print(matrix)

model_path = OUTPUT / "fruit_quality_model.joblib"
metrics_path = REPORTS / "model_metrics.json"

joblib.dump(model, model_path)

metrics = {
    "model": "RandomForestClassifier",
    "dataset": str(DATASET),
    "original_dataset_rows": 10995,
    "cleaned_dataset_rows": len(X),
    "training_rows": len(X_train),
    "testing_rows": len(X_test),
    "features": ["Fruit"] + NUMERIC,
    "target": "Class",
    "classes": ["Bad", "Good"],
    "accuracy": accuracy,
    "classification_report": report,
    "confusion_matrix": matrix.tolist(),
    "confusion_matrix_labels": ["Bad", "Good"],
    "random_state": 42
}

metrics_path.write_text(
    json.dumps(metrics, indent=4),
    encoding="utf-8"
)

print("\nMODEL SAVED:", model_path)
print("EVALUATION SAVED:", metrics_path)
