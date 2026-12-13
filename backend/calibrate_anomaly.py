# IntelliMaint - Anomaly Score Calibration
# Calculate fixed anomaly score limits using normal training samples.

import pandas as pd
import joblib

from pathlib import Path
from sklearn.model_selection import train_test_split

from backend.model_loader import preprocessor, isolation_model

# Locate dataset and model directories
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "raw" / "ai4i2020.csv"
MODEL_DIR = BASE_DIR / "models"

# Load the original dataset
df = pd.read_csv(DATA_PATH)

# Select the same features used during model training
feature_columns = [
    "Type",
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]"
]

target_column = "Machine failure"

X = df[feature_columns]
y = df[target_column]

# Recreate the original stratified training split
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

# Transform training data using the saved preprocessing pipeline
X_train_processed = preprocessor.transform(X_train)

# Select only normal training samples
X_train_normal = X_train_processed[y_train == 0]

# Calculate anomaly scores for normal training samples
normal_scores = -isolation_model.decision_function(X_train_normal)

# Calculate fixed calibration limits
anomaly_min = float(pd.Series(normal_scores).quantile(0.01))
anomaly_max = float(pd.Series(normal_scores).quantile(0.99))

# Save calibration values
calibration = {
    "anomaly_min": anomaly_min,
    "anomaly_max": anomaly_max
}

joblib.dump(calibration, MODEL_DIR / "anomaly_calibration.pkl")

print("Anomaly calibration completed!")
print("Minimum score:", anomaly_min)
print("Maximum score:", anomaly_max)