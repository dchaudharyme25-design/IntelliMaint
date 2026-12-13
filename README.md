# IntelliMaint
AI-Powered Predictive Maintenance System
# IntelliMaint – AI-Powered Predictive Maintenance System

<p align="center">
  <a href="https://intelli-maint.vercel.app">
    <strong>🚀 LIVE DEMO – Try IntelliMaint</strong>
  </a>
</p>

**GitHub Repository:** [IntelliMaint](https://github.com/dchaudharyme25-design/IntelliMaint)

**Backend API Documentation:** [Swagger API Docs](https://intellimaint-l9ra.onrender.com/docs)

# IntelliMaint – AI-Powered Predictive Maintenance System

📌 Overview

**IntelliMaint** is an AI-powered predictive maintenance system designed to predict potential machine failures, detect abnormal operating conditions, and generate intelligent maintenance recommendations using Machine Learning and Explainable AI.

Traditional maintenance approaches often rely on fixed schedules or reactive repairs after equipment failure. IntelliMaint explores a data-driven approach that analyzes machine sensor parameters to estimate failure risk and machine health.

The system combines a Random Forest classification model, Isolation Forest anomaly detection, and SHAP-based explainability to provide interpretable predictions through an interactive web dashboard.

### 🎯 Key Objectives

- Predict the probability of machine failure using sensor data.
- Detect unusual machine operating patterns through anomaly detection.
- Estimate machine health using a hybrid risk scoring approach.
- Explain model predictions using SHAP feature contributions.
- Generate condition-based maintenance recommendations.
- Provide an interactive web interface for real-time predictions.

---

## 🚀 Live Application

**Try IntelliMaint:** [https://intelli-maint.vercel.app](https://intelli-maint.vercel.app)

**Backend API:** [https://intellimaint-l9ra.onrender.com](https://intellimaint-l9ra.onrender.com)

**Swagger API Documentation:** [https://intellimaint-l9ra.onrender.com/docs](https://intellimaint-l9ra.onrender.com/docs)

---

## ✨ Key Features

| Feature                     | Description                                                            |
| --------------------------- | ---------------------------------------------------------------------- |
| Machine Failure Prediction  | Predicts failure probability using Random Forest.                      |
| Anomaly Detection           | Identifies abnormal operating conditions using Isolation Forest.       |
| Hybrid Risk Assessment      | Combines failure probability and anomaly score.                        |
| Machine Health Score        | Calculates an estimated health score from 0–100.                       |
| Explainable AI              | Uses SHAP to identify influential sensor features.                     |
| Maintenance Recommendations | Generates recommendations based on machine condition and SHAP results. |
| Interactive Dashboard       | Provides a user-friendly interface for machine health monitoring.      |
| REST API                    | Connects the frontend with ML prediction and explanation services.     |

---

## 🧠 Machine Learning Architecture

IntelliMaint uses a combination of supervised learning, unsupervised anomaly detection, and explainable AI.

### 1. Random Forest – Failure Prediction

- Supervised classification model.
- Predicts the probability of machine failure.
- Uses an optimized classification threshold of 0.36.
- Handles nonlinear relationships between machine sensor parameters.

### 2. Isolation Forest – Anomaly Detection

- Unsupervised anomaly detection algorithm.
- Identifies unusual machine operating patterns.
- Produces an anomaly score that is normalized for risk assessment.

### 3. Hybrid Risk Scoring

The system combines failure probability and anomaly score to estimate machine risk.

**Hybrid Risk Formula:**

`Hybrid Risk = 0.70 × Failure Probability + 0.30 × Anomaly Score`

**Machine Health Score:**

`Health Score = (1 − Hybrid Risk) × 100`

The resulting health score is used to classify machine conditions:

| Health Score | Machine Status |
| ------------ | -------------- |
| 80–100       | Healthy        |
| 60–79.99     | Warning        |
| Below 60     | Critical       |

These thresholds are prototype-defined indicators, not validated industrial safety limits.

### 4. Explainable AI – SHAP

SHAP (SHapley Additive exPlanations) is integrated to explain model predictions.

It helps identify:

- Which sensor features influence a prediction.
- Whether a feature increases or decreases the predicted failure output.
- The most influential features contributing to a particular prediction.

### 5. Intelligent Maintenance Recommendations

The system combines machine health status and SHAP feature contributions to generate condition-based maintenance recommendations.

---

## 📊 Dataset Information

**Dataset:** AI4I 2020 Predictive Maintenance Dataset

The project uses the AI4I 2020 dataset, a synthetic predictive maintenance dataset containing 10,000 records.

| Dataset Property        |  Value |
| ----------------------- | -----: |
| Total Records           | 10,000 |
| Selected Input Features |      6 |
| Training Samples        |  8,000 |
| Testing Samples         |  2,000 |
| Normal Machine Records  |  9,661 |
| Machine Failure Records |    339 |

### Input Features

| Feature             | Description                     |
| ------------------- | ------------------------------- |
| Type                | Machine quality type (L, M, H)  |
| Air Temperature     | Ambient air temperature (K)     |
| Process Temperature | Machine process temperature (K) |
| Rotational Speed    | Rotational speed (rpm)          |
| Torque              | Applied torque (Nm)             |
| Tool Wear           | Tool wear time (minutes)        |

**Note:** AI4I 2020 is a synthetic dataset. The project demonstrates a predictive maintenance prototype and has not been validated for deployment in real industrial machinery.

---

## 🛠️ Technology Stack

### Frontend

- React.js
- Vite
- JavaScript
- CSS
- REST API Integration

### Backend

- Python
- FastAPI
- Pydantic
- Uvicorn

### Machine Learning & Explainable AI

- Scikit-learn
- Random Forest
- Isolation Forest
- SHAP

### Data Processing

- Pandas
- NumPy

### Deployment & Version Control

- Git
- GitHub
- Vercel – Frontend Hosting
- Render – Backend Hosting

---

## 🏗️ System Architecture

```text
                 USER
                   |
                   v
          REACT FRONTEND
              (Vercel)
                   |
                   | REST API / JSON
                   |
                   v
           FASTAPI BACKEND
              (Render)
                   |
          +--------+--------+
          |        |        |
          v        v        v
       Random   Isolation   SHAP
       Forest    Forest   Explainer
          |        |        |
          +--------+--------+
                   |
                   v
           HYBRID RISK ENGINE
                   |
                   v
          MACHINE HEALTH SCORE
                   |
                   v
        MAINTENANCE RECOMMENDATIONS
                   |
                   v
          RESULTS ON DASHBOARD
```

---

## 🔌 API Endpoints

The backend exposes the following REST API endpoints:

| Method | Endpoint                      | Purpose                                          |
| ------ | ----------------------------- | ------------------------------------------------ |
| GET    | `/`                           | API welcome message                              |
| GET    | `/health`                     | Backend health check                             |
| POST   | `/predict`                    | Machine failure prediction and health assessment |
| POST   | `/explain`                    | SHAP-based prediction explanation                |
| POST   | `/maintenance/recommendation` | Intelligent maintenance recommendations          |

### Example Input

```json
{
  "Type": "M",
  "air_temperature": 298.1,
  "process_temperature": 308.6,
  "rotational_speed": 1550,
  "torque": 42.0,
  "tool_wear": 120
}
```

---

## 📈 Model Evaluation

The following results were obtained during model evaluation on the project dataset.

| Model                 | Precision | Recall | F1-Score | ROC-AUC |
| --------------------- | --------: | -----: | -------: | ------: |
| Logistic Regression   |    0.1418 | 0.8235 |   0.2419 |  0.9070 |
| Random Forest (Tuned) |    0.8571 | 0.6176 |   0.7179 |  0.9634 |

**Best-performing classification model:** Tuned Random Forest.

The model comparison highlights the importance of evaluating precision, recall, F1-score, and ROC-AUC, particularly when working with imbalanced machine failure data.

---

## 📂 Project Structure

```text
IntelliMaint/
│
├── backend/
│   ├── main.py
│   ├── model_loader.py
│   └── maintenance.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── models/
│   ├── random_forest_model.pkl
│   ├── isolation_forest_model.pkl
│   ├── preprocessor.pkl
│   └── best_threshold.pkl
│
├── notebooks/
│   └── IntelliMaint.ipynb
│
├── requirements.txt
└── README.md
```

---

## ⚙️ Local Setup and Installation

### Prerequisites

- Python 3.10+
- Node.js and npm
- Git

### 1. Clone Repository

```bash
git clone https://github.com/dchaudharyme25-design/IntelliMaint.git

cd IntelliMaint
```

### 2. Backend Setup

```bash
python -m venv .venv
```

Activate the virtual environment:

**Mac/Linux:**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn backend.main:app --reload
```

Backend URL:

`http://127.0.0.1:8000`

API Documentation:

`http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend URL:

`http://localhost:5173`

**Note:** Ensure the required trained model files are available in the expected project locations and configure the frontend API base URL for local development when running locally.

---

## 🌐 Deployment

IntelliMaint is deployed using separate frontend and backend hosting services.

| Component   | Platform | Status    |
| ----------- | -------- | --------- |
| Frontend    | Vercel   | Deployed  |
| Backend     | Render   | Deployed  |
| Source Code | GitHub   | Available |

The React frontend communicates with the FastAPI backend through REST API requests. The backend loads the trained ML models and returns prediction, explanation, and maintenance recommendation results.

---

## 🔮 Future Enhancements

- Real-time machine sensor data integration.
- Live IoT monitoring and streaming.
- Time-series-based failure forecasting.
- Historical machine health analytics.
- Automated maintenance scheduling.
- Model drift detection and retraining.
- Integration with industrial monitoring systems.

---

## 👩‍💻 Author

**Divya Chaudhary**

M.Tech – Computer Science and Engineering (AI/ML)

Thapar Institute of Engineering & Technology

[GitHub](https://github.com/dchaudharyme25-design)

---

## ⭐ Acknowledgements

- AI4I 2020 Predictive Maintenance Dataset.
- Scikit-learn documentation.
- SHAP documentation.
- FastAPI documentation.
