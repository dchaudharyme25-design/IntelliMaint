
# IntelliMaint - Smart Maintenance Recommendation Engine
# Generates rule-based maintenance plans using machine health
# status and SHAP feature contributions.

from typing import List, Dict, Any


def generate_maintenance_plan(
    health_status: str,
    top_features: List[Dict[str, Any]] = None
) -> Dict[str, Any]:

    # Default values
    top_features = top_features or []

    # Normalize health status
    health_status = health_status.strip().capitalize()

    # Determine maintenance priority
    priority_mapping = {
        "Healthy": "Low",
        "Warning": "Medium",
        "Critical": "High"
    }

    priority = priority_mapping.get(
        health_status,
        "Not Classified"
    )

    # Prepare maintenance actions
    actions = []

    # Add general recommendations based on machine health
    if health_status == "Critical":

        actions.extend([
            "Arrange an immediate machine inspection.",
            "Review recent sensor readings and machine operating conditions.",
            "Escalate the machine for maintenance-team assessment."
        ])

    elif health_status == "Warning":

        actions.extend([
            "Schedule a preventive maintenance inspection.",
            "Review machine operating parameters.",
            "Monitor sensor readings for unusual changes."
        ])

    elif health_status == "Healthy":

        actions.extend([
            "Continue routine machine monitoring.",
            "Follow the regular preventive maintenance schedule."
        ])

    else:

        actions.append(
            "Verify machine health information before assigning maintenance."
        )

    # Map positively contributing SHAP features to inspection suggestions
    feature_actions = {
        "Torque [Nm]": (
            "Inspect torque readings and check for unusual load conditions."
        ),
        "Rotational speed [rpm]": (
            "Review rotational speed and inspect for abnormal speed variations."
        ),
        "Tool wear [min]": (
            "Inspect tool wear and evaluate whether tool replacement is required."
        ),
        "Air temperature [K]": (
            "Review air temperature readings and inspect cooling conditions."
        ),
        "Process temperature [K]": (
            "Review process temperature and inspect temperature-control conditions."
        )
    }

    # Add actions only for features increasing failure-class output
    for feature in top_features:

        feature_name = feature.get("feature", "")
        shap_value = float(feature.get("shap_value", 0))

        # Ignore features that decrease failure-class output
        if shap_value <= 0:
            continue

        # Remove preprocessing prefixes from feature names
        clean_name = (
            feature_name
            .replace("num__", "")
            .replace("cat__", "")
        )

        # Match the feature to a maintenance action
        if clean_name in feature_actions:

            action = feature_actions[clean_name]

            if action not in actions:
                actions.append(action)

    # Assign a suggested review window based on priority.
    # These are prototype workflow suggestions, not validated
    # industrial maintenance intervals.
    review_window = {
        "High": "Immediate assessment",
        "Medium": "Schedule a timely inspection",
        "Low": "Next routine maintenance cycle",
        "Not Classified": "After health status verification"
    }

    # Return structured maintenance plan
    return {
        "health_status": health_status,
        "maintenance_priority": priority,
        "suggested_review": review_window[priority],
        "recommended_actions": actions,
        "explanation": (
            "Recommendations are generated using prototype rules "
            "and model feature contributions. They require "
            "engineering validation before operational use."
        )
    }
