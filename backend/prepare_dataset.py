import json
from pathlib import Path
import pandas as pd

root = Path(__file__).parent
source = root / "data" / "raw" / "Dataset.csv"
processed = root / "data" / "processed"
reports = root / "reports"

processed.mkdir(parents=True, exist_ok=True)
reports.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(source)

original_rows = len(df)

# Normalize text
df["Fruit"] = df["Fruit"].astype(str).str.strip().str.capitalize()
df["Class"] = df["Class"].astype(str).str.strip().str.capitalize()

missing_before = df.isna().sum().to_dict()
duplicates = int(df.duplicated().sum())

# Remove exact duplicate rows
clean = df.drop_duplicates().copy()

features = ["Fruit", "Temp", "Humid (%)", "Light (Fux)", "CO2 (pmm)"]

conflicts = int(
    (clean.groupby(features)["Class"].nunique() > 1).sum()
)

clean_path = processed / "Dataset_cleaned.csv"
clean.to_csv(clean_path, index=False)

numeric = ["Temp", "Humid (%)", "Light (Fux)", "CO2 (pmm)"]

analysis = {
    "source_file": str(source),
    "original_rows": original_rows,
    "cleaned_rows": len(clean),
    "duplicate_rows_removed": duplicates,
    "missing_values_before_cleaning": {
        str(k): int(v) for k, v in missing_before.items()
    },
    "missing_values_after_cleaning": {
        str(k): int(v) for k, v in clean.isna().sum().items()
    },
    "columns": clean.columns.tolist(),
    "features": features,
    "target": "Class",
    "class_distribution": {
        str(k): int(v) for k, v in clean["Class"].value_counts().items()
    },
    "fruit_distribution": {
        str(k): int(v) for k, v in clean["Fruit"].value_counts().items()
    },
    "conflicting_feature_combinations": conflicts,
    "numerical_statistics": clean[numeric].describe().round(3).to_dict()
}

report_path = reports / "dataset_analysis.json"
report_path.write_text(json.dumps(analysis, indent=4), encoding="utf-8")

print("PREPROCESSING COMPLETED")
print("Original rows:", original_rows)
print("Duplicates removed:", duplicates)
print("Cleaned rows:", len(clean))
print("Missing values:", int(clean.isna().sum().sum()))
print("Conflicting feature combinations:", conflicts)
print("Clean dataset:", clean_path)
print("Analysis report:", report_path)
