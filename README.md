# TrafficIntel AI - AI-Based Traffic Congestion Prediction Platform

A production-quality traffic intelligence web application that leverages spatiotemporal telemetry, live meteorological fusion, and Random Forest machine learning to forecast urban roadway bottlenecks at 15, 30, and 60-minute horizons.

## 1. System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Client (HTML5 / Bootstrap 5 / Leaflet.js / Chart.js)"]
        UI_Landing["Landing Page (index.html)"]
        UI_Dash["Command Dashboard (dashboard.html)"]
        UI_Pred["AI Prediction Studio (predictions.html)"]
        UI_Route["Route Planner (route-planner.html)"]
        UI_Reports["Community Hazards (reports.html)"]
        UI_Analytics["Analytics & Metrics (analytics.html)"]
    end

    subgraph Backend["FastAPI REST Backend (Python 3.12)"]
        API_Gateway["API Router (/api)"]
        Auth_Service["JWT & Bcrypt Security"]
        ML_Engine["ML Service (Random Forest Classifier)"]
        Route_Engine["Routing Service (OSRM + Delay Heuristics)"]
        Geo_Service["Geocoding Service (Nominatim OSM)"]
        Weather_Service["Weather Service (Open-Meteo)"]
        Traffic_Service["Telemetry Service (TomTom / OSM Baseline)"]
    end

    subgraph Data["Persistence & Machine Learning"]
        SQL_DB[("Relational DB (MySQL / SQLite Fallback)")]
        ML_Model["Model Artifact (rf_traffic_model.joblib)"]
        ML_Meta["Metadata & Metrics (model_metadata.json)"]
    end

    Client -->|RESTful JSON / Bearer JWT| API_Gateway
    API_Gateway --> Auth_Service
    API_Gateway --> ML_Engine
    API_Gateway --> Route_Engine
    API_Gateway --> Geo_Service
    API_Gateway --> Weather_Service
    API_Gateway --> Traffic_Service

    Auth_Service --> SQL_DB
    ML_Engine --> ML_Model
    ML_Engine --> ML_Meta
    Route_Engine --> SQL_DB
    Traffic_Service --> SQL_DB
```
### Launch the Web Application
```powershell
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
Open your browser and navigate to:
- **Application**: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
- **Interactive OpenAPI Documentation**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 24/7 Cloud Deployment (Frontend + Backend Connected)
GitHub Pages only serves static HTML/CSS/JS files and cannot execute the Python FastAPI backend or ML model. To keep the full-stack application live anytime:
- **1-Click Deploy on Render:** [Deploy to Render](https://render.com/deploy?repo=https://github.com/ragavimanickam0-dev/traffic-congestion-ai) (uses `render.yaml` to build the ML model, seed the database, and serve both `/api` and `frontend/` together).
- **GitHub Pages + Remote Backend:** Append `?api=https://<your-backend-url>` to your GitHub Pages URL or enter your backend URL in the top connection bar.

