
# IntelliMaint - Model Loader
# Load trained ML models and SHAP explainer.

import joblib
import shap
from pathlib import Path

# Locate project's models directory
BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = BASE_DIR / "models"

# Load trained Random Forest model
rf_model = joblib.load(MODEL_DIR / "random_forest_model.pkl")

# Load preprocessing pipeline
preprocessor = joblib.load(MODEL_DIR / "preprocessor.pkl")

# Load Isolation Forest model
isolation_model = joblib.load(MODEL_DIR / "isolation_forest_model.pkl")

# Load optimized classification threshold
best_threshold = joblib.load(MODEL_DIR / "best_threshold.pkl")

# Load anomaly calibration values
calibration = joblib.load(MODEL_DIR / "anomaly_calibration.pkl")

anomaly_min = calibration["anomaly_min"]
anomaly_max = calibration["anomaly_max"]

# Initialize SHAP TreeExplainer using trained Random Forest
shap_explainer = shap.TreeExplainer(rf_model)

print("All IntelliMaint models loaded successfully!")
print("Best classification threshold:", best_threshold)
print("Anomaly calibration loaded successfully!")
print("SHAP TreeExplainer initialized successfully!")
