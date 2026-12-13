
# IntelliMaint - Predictive Maintenance API
# Machine failure prediction and Explainable AI using SHAP.

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import pandas as pd
import numpy as np
from backend.maintenance import generate_maintenance_plan
# Import trained ML models and SHAP explainer
from backend.model_loader import (
    rf_model,
    preprocessor,
    isolation_model,
    best_threshold,
    anomaly_min,
    anomaly_max,
    shap_explainer
)

# Initialize FastAPI application
app = FastAPI(
    title="IntelliMaint API",
    description="AI-powered Predictive Maintenance and Explainable AI System",
    version="1.1.0"
)


# Define machine sensor input structure
class MachineInput(BaseModel):
    Type: str = Field(description="Machine quality type: L, M or H")
    air_temperature: float = Field(gt=0)
    process_temperature: float = Field(gt=0)
    rotational_speed: float = Field(gt=0)
    torque: float = Field(ge=0)
    tool_wear: float = Field(ge=0)


# Convert sensor input into model-ready DataFrame
def prepare_machine_data(machine: MachineInput):

    return pd.DataFrame([{
        "Type": machine.Type,
        "Air temperature [K]": machine.air_temperature,
        "Process temperature [K]": machine.process_temperature,
        "Rotational speed [rpm]": machine.rotational_speed,
        "Torque [Nm]": machine.torque,
        "Tool wear [min]": machine.tool_wear
    }])


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to IntelliMaint API!",
        "status": "Backend is running successfully"
    }


# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "models_loaded": True,
        "shap_loaded": True
    }


# Main machine failure prediction endpoint
@app.post("/predict")
def predict_machine_failure(machine: MachineInput):

    # Prepare input
    input_data = prepare_machine_data(machine)

    # Apply preprocessing
    processed_data = preprocessor.transform(input_data)

    # Predict failure probability
    failure_probability = float(
        rf_model.predict_proba(processed_data)[0][1]
    )

    # Apply optimized classification threshold
    failure_prediction = int(
        failure_probability >= best_threshold
    )

    # Calculate anomaly score
    raw_anomaly_score = float(
        -isolation_model.decision_function(processed_data)[0]
    )

    # Normalize anomaly score
    anomaly_score = (
        (raw_anomaly_score - anomaly_min) /
        (anomaly_max - anomaly_min + 1e-10)
    )

    anomaly_score = max(0.0, min(1.0, anomaly_score))

    # Calculate hybrid machine risk
    hybrid_risk = (
        0.70 * failure_probability +
        0.30 * anomaly_score
    )

    # Calculate prototype health score
    health_score = (1 - hybrid_risk) * 100

    # Determine machine status
    if health_score >= 80:
        health_status = "Healthy"
    elif health_score >= 60:
        health_status = "Warning"
    else:
        health_status = "Critical"

    # Maintenance recommendation
    if health_status == "Critical":
        recommendation = (
            "Immediate inspection required. "
            "Consider stopping the machine until inspected."
        )
    elif health_status == "Warning":
        recommendation = (
            "Schedule preventive maintenance. "
            "Inspect torque, rotational speed and tool wear."
        )
    else:
        recommendation = (
            "Machine is within the estimated healthy range. "
            "Continue routine monitoring."
        )

    return {
        "failure_probability": round(failure_probability * 100, 2),
        "failure_prediction": failure_prediction,
        "anomaly_score": round(anomaly_score * 100, 2),
        "hybrid_risk": round(hybrid_risk * 100, 2),
        "health_score": round(health_score, 2),
        "health_status": health_status,
        "maintenance_recommendation": recommendation
    }


# SHAP Explainable AI endpoint
@app.post("/explain")
def explain_machine_prediction(machine: MachineInput):

    try:
        # Prepare machine sensor data
        input_data = prepare_machine_data(machine)

        # Apply the same preprocessing used by the ML model
        processed_data = preprocessor.transform(input_data)

        # Calculate SHAP explanation
        shap_explanation = shap_explainer(processed_data)

        # Extract SHAP values
        shap_values = np.asarray(shap_explanation.values)

        # Handle binary classification output shapes
        if shap_values.ndim == 3:

            if shap_values.shape[-1] == 2:
                # Shape: samples, features, classes
                feature_values = shap_values[0, :, 1]

            elif shap_values.shape[0] == 2:
                # Shape: classes, samples, features
                feature_values = shap_values[1, 0, :]

            else:
                raise ValueError(
                    f"Unsupported SHAP output shape: {shap_values.shape}"
                )

        elif shap_values.ndim == 2:
            # Shape: samples, features
            feature_values = shap_values[0, :]

        else:
            raise ValueError(
                f"Unsupported SHAP output shape: {shap_values.shape}"
            )

        # Get transformed feature names
        try:
            feature_names = preprocessor.get_feature_names_out()
        except Exception:
            feature_names = [
                f"Feature {i + 1}"
                for i in range(len(feature_values))
            ]

        # Ensure feature names match SHAP values
        if len(feature_names) != len(feature_values):
            feature_names = [
                f"Feature {i + 1}"
                for i in range(len(feature_values))
            ]

        # Calculate predicted failure probability
        failure_probability = float(
            rf_model.predict_proba(processed_data)[0][1]
        )

        # Prepare feature contributions
        contributions = []

        for name, value in zip(feature_names, feature_values):

            value = float(value)

            contributions.append({
                "feature": str(name),
                "shap_value": round(value, 6),
                "direction": (
                    "Increases failure prediction"
                    if value > 0
                    else "Decreases failure prediction"
                    if value < 0
                    else "No contribution"
                )
            })

        # Sort features by absolute SHAP contribution
        contributions.sort(
            key=lambda item: abs(item["shap_value"]),
            reverse=True
        )

        # Return explanation
        return {
            "failure_probability": round(
                failure_probability * 100, 2
            ),
            "explanation_type": (
                "SHAP feature contributions for the failure class"
            ),
            "top_features": contributions[:5],
            "all_features": contributions
        }

    except Exception as error:
        print("SHAP explanation error:", str(error))

        raise HTTPException(
            status_code=500,
            detail=f"Unable to generate SHAP explanation: {str(error)}"
        )


# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
  allow_origins=[
    "http://localhost:5173",
    "https://intelli-maint.vercel.app"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
# Smart Maintenance Recommendation API
@app.post("/maintenance/recommendation")
def get_maintenance_recommendation(machine: MachineInput):

    try:
        # Generate machine health prediction
        prediction = predict_machine_failure(machine)

        # Generate SHAP explanation
        explanation = explain_machine_prediction(machine)

        # Generate maintenance plan
        maintenance_plan = generate_maintenance_plan(
            health_status=prediction["health_status"],
            top_features=explanation["top_features"]
        )

        return {
            "machine_health": prediction,
            "maintenance": maintenance_plan
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Maintenance recommendation failed: {str(error)}"
        )