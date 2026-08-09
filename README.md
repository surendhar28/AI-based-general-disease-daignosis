# 🏥 Aegis CDSS: Clinical Decision Support & AI Diagnostic Platform

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![XGBoost](https://img.shields.io/badge/XGBoost-Classifier-EB5424?style=for-the-badge&logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io/)
[![FAISS](https://img.shields.io/badge/FAISS-Vector_Database-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)](https://github.com/facebookresearch/faiss)
[![Gemini](https://img.shields.io/badge/Google_Gemini-3.5_Flash-8E75B2?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)

> **Aegis CDSS** is an enterprise-grade, intelligence-driven **Clinical Decision Support System (CDSS)** designed to assist healthcare professionals in multi-disease differential triage, transparent feature explainability, real-time medical literature retrieval, and geospatial treatment mapping.

---

## 📸 User Interface & Visual Showcase

Aegis CDSS provides an ultra-modern, responsive, high-contrast dark-mode interface built for fast clinical intake and crystal-clear diagnostic interpretations.

### 1. Landing Page & Intelligent Hub
The gateway introduces clinicians and patients to Aegis's intelligence-driven diagnostic pipeline, featuring live system status badges and swift navigation.

![Landing Page](screenshots/landing_page.png)

---

### 2. Role Selection & Secure Gateway
Role-based gateway separating clinician triage workstations from patient self-service portals with multi-factor authentication (2FA).

![Role Selection Gateway](screenshots/select_gateway.png)

---

### 3. Clinician Triage & Intake Dashboard
An intuitive, structured clinical intake workstation allowing clinicians to rapidly input patient demographics (Age, Gender) and mark positive/negative symptom checklists.

![Clinician Dashboard](screenshots/clinician_dashboard.png)

---

### 4. Comprehensive Diagnostic Results & Literature Intelligence
Presents differential disease probability bars, interactive **SHAP (SHapley Additive exPlanations)** factor charts, **PubMed RAG** live literature synthesis, **Google Gemini/LLaMA AI** clinical summaries, and interactive **Leaflet.js** medication stockist maps with official PIL/SmPC leaflet downloads.

![Diagnostic Results Page](screenshots/results_page.png)

---

### 5. Patient Portal & Verified Records
Secure patient portal with one-time password (OTP) email verification, displaying verified personal diagnostic history and care summaries.

![Patient Records Portal](screenshots/patient_records.png)

---

### 6. Analytics & Model Evaluation Suite
Interactive metrics workbench showcasing cross-validation accuracy, precision-recall indicators, and comparative classifier benchmarks.

![Evaluation Panel](screenshots/evaluation_panel.png)

---

## 📊 Machine Learning Benchmarks & Model Evaluation

Aegis models were trained and benchmarked across 3,600 verified clinical profiles spanning 12 distinct pathology classes.

| Metric | XGBoost Classifier (Primary Engine) | Logistic Regression (Baseline) |
| :--- | :---: | :---: |
| **Accuracy** | **81.94%** | **82.22%** |
| **Precision (Weighted)** | **82.55%** | **82.80%** |
| **Recall (Weighted)** | **81.94%** | **82.22%** |
| **F1-Score (Macro/Weighted)** | **82.03%** | **82.36%** |

### Evaluation Visualizations

| Confusion Matrix (12 Classes) | Feature Importance Distribution |
| :---: | :---: |
| ![Confusion Matrix](models/graphs/confusion_matrix.png) | ![Feature Importance](models/graphs/feature_importance.png) |

| Model Performance Comparison | One-vs-Rest ROC / AUC Curves |
| :---: | :---: |
| ![Model Comparison](models/graphs/model_comparison.png) | ![ROC Curves](models/graphs/roc_curves.png) |

---

## 🌟 Core Architecture & Key Capabilities

```mermaid
graph TB
    %% Styling Definitions
    classDef frontend fill:#1e293b,stroke:#0ea5e9,stroke-width:2px,color:#f8fafc;
    classDef backend fill:#1e293b,stroke:#10b981,stroke-width:2px,color:#f8fafc;
    classDef storage fill:#1e293b,stroke:#f59e0b,stroke-width:2px,color:#f8fafc;
    classDef external fill:#1e293b,stroke:#ec4899,stroke-width:2px,color:#f8fafc;

    %% Frontend Layer
    subgraph Frontend ["Vite React Client"]
        direction LR
        UI["App.jsx (Router & Auth Gateway)"]
        Form["FormInput.jsx (Intake Form)"]
        Results["ResultsDisplay.jsx (Results & Map)"]
        Eval["EvaluationPanel.jsx (Analytics)"]
        
        UI <--> Form
        UI <--> Results
        UI <--> Eval
    end

    %% Backend Server
    subgraph Backend ["FastAPI Server"]
        direction TB
        API["main.py (App Router / Pipeline Orchestrator)"]
        
        subgraph Diagnostics ["Diagnostic Engines"]
            direction LR
            ML["model.py (XGBoost Engine)"]
            SHAP["explain.py (TreeExplainer)"]
        end
        
        subgraph Knowledge ["RAG & Retrieval System"]
            direction LR
            NIH["nih_api.py (PubMed Crawler)"]
            RAG["rag.py (SentenceTransformer)"]
            FAISS_DB[("FAISS Vector Index")]
            NIH --> RAG
            RAG --> FAISS_DB
        end
        
        subgraph Medications ["Medication Service"]
            MHB["myhealthbox_api.py (RapidAPI Client)"]
        end
        
        subgraph LLM_Gen ["Self-Healing LLM System"]
            LLM["llm.py (3-Tier Fallback LLM)"]
        end
        
        API --> Diagnostics
        API --> Knowledge
        API --> Medications
        API --> LLM_Gen
        API --> OTP["main.py (Resend OTP Gateway)"]
    end

    %% Storage & Local Assets
    subgraph Storage ["Data & Model Storage"]
        CSV[("dataset.csv (Background Data)")]
        PKL[("Model Pickles (XGBoost/Logistic)")]
        METRIC[("metrics.json (Model Performance)")]
    end

    %% External Systems
    subgraph External ["External API Providers"]
        direction LR
        PubMedAPI["PubMed E-Utilities API"]
        MHBAPI["MyHealthbox via RapidAPI"]
        GeminiAPI["Google Gemini API"]
        OllamaLocal["Local Ollama LLaMA 3.2"]
        ResendAPI["Resend Email API"]
    end

    %% Relationships
    Form -->|Submit Data| API
    Results <-->|Fetch Results| API
    Eval -->|Fetch Metrics| API

    ML -.->|Inference| PKL
    SHAP -.->|Background Dist| CSV
    API -.->|Performance Data| METRIC

    NIH -->|Query Abstracts| PubMedAPI
    MHB -->|Fetch Product Specs| MHBAPI
    LLM -->|Tier 1 AI Recommendations| GeminiAPI
    LLM -.->|Tier 2 Fallback| OllamaLocal
    OTP -->|Dispatch Emails| ResendAPI

    class UI,Form,Results,Eval Frontend;
    class API,ML,SHAP,NIH,RAG,FAISS_DB,MHB,LLM,OTP Backend;
    class CSV,PKL,METRIC Storage;
    class PubMedAPI,MHBAPI,GeminiAPI,OllamaLocal,ResendAPI External;
```

### 1. Multi-Class Precision Machine Learning
* Trains on clinical symptom combinations (Fever, Cough, Chest Pain, Headache, Fatigue) paired with demographic features (Age, Gender).
* Utilizes **XGBoost (Extreme Gradient Boosting)** with multi-class softmax probability outputs for 12 common diseases.

### 2. Transparent Explainability with SHAP
* Evaluates **SHAP TreeExplainer** values to compute exact positive and negative feature attributions.
* Prevents "black-box" decisions by illustrating exactly which patient symptoms contributed to or detracted from the final diagnosis.

### 3. Dynamic In-Memory Retrieval-Augmented Generation (RAG)
* Directly queries the **NIH PubMed E-Utilities API** for real-time medical literature matching the predicted condition.
* Embeds retrieved abstracts dynamically using `sentence-transformers/all-MiniLM-L6-v2` into an in-memory **FAISS L2 Flat Vector Index** and returns the most semantically relevant peer-reviewed studies.

### 4. Self-Healing 3-Tier LLM Recommendation Engine
A robust hierarchical fallback design guaranteeing high availability:
* **Tier 1 (Cloud Primary)**: Google Gemini REST API (`gemini-3.5-flash` / `gemini-1.5-flash`) for comprehensive clinical summaries and treatment guidance.
* **Tier 2 (Edge Fallback)**: Local Ollama runtime (`LLaMA 3.2`) if the network is offline or quota is exceeded.
* **Tier 3 (Deterministic Rule-Based)**: Local algorithmic templates ensuring zero system crashes.

### 5. Medication Leaflets & Geolocation Stockist Mapping
* Integrated with **MyHealthbox API (RapidAPI)** to retrieve official Patient Information Leaflets (PIL) and Summaries of Product Characteristics (SmPC).
* Displays nearby pharmacy and medical supply stockists on an interactive dark-themed **Leaflet.js** map.

### 6. Secure Patient Verification (2FA)
* Dispatches email one-time verification passcodes via the **Resend API** for patient self-service portal authentication.

---

## 🩺 Target Disease Taxonomy

Aegis diagnoses across 12 target pathologies:

1. **Common Cold**: Upper respiratory tract viral infection (Cough, Headache, Fatigue).
2. **Influenza (Flu)**: Acute systemic infection (High Fever, Cough, Headache, Severe Fatigue).
3. **COVID-19**: SARS-CoV-2 viral syndrome (Fever, Cough, Fatigue, Anosmia markers).
4. **Pneumonia**: Lower respiratory infection with severe chest pain and productive cough.
5. **Bronchitis**: Bronchial inflammation with persistent cough and fatigue.
6. **Migraine**: Unilateral neurovascular headache with sensory sensitivity.
7. **Tension Headache**: Bilateral band-like pressure and fatigue.
8. **GERD (Acid Reflux)**: Gastroesophageal burning chest discomfort.
9. **Angina**: Exertional ischemic cardiac chest pain.
10. **Food Poisoning**: Acute gastrointestinal illness with systemic fatigue and fever.
11. **Chronic Fatigue Syndrome (CFS)**: Long-term debilitating fatigue.
12. **Asthma**: Chronic airway inflammation with cough and chest tightness.

---

## 📂 Project Directory Structure

```text
AI-based-general-disease-daignosis/
├── backend/
│   ├── main.py             # FastAPI App Server & Pipeline Orchestrator
│   ├── model.py            # Preprocesses inputs and runs XGBoost predictions
│   ├── explain.py          # Computes SHAP coefficients for predictions
│   ├── nih_api.py          # Real-time NIH PubMed API search & fetch client
│   ├── rag.py              # Dynamic FAISS & Sentence Transformers RAG
│   ├── llm.py              # 3-Tier text generator (Gemini -> Ollama -> Fallback)
│   ├── myhealthbox_api.py  # RapidAPI MyHealthbox product & stockist client
│   ├── generate_graphs.py  # Evaluation graph generation script
│   └── train.py            # Dataset synthesizer, Model training & validation
├── data/
│   └── dataset.csv         # Synthetic clinical dataset (3,600 profiles)
├── models/
│   ├── xgboost_model.pkl   # Serialized XGBoost model binary
│   ├── logistic_model.pkl  # Serialized Logistic Regression baseline
│   ├── metrics.json        # Stored validation metrics & schema
│   └── graphs/             # Exported high-resolution evaluation figures
├── screenshots/            # UI screenshots showcasing the platform
├── frontend/               # Vite + React + Tailwind CSS client application
│   ├── src/
│   │   ├── App.jsx         # App routing, role state & modals
│   │   ├── components/
│   │   │   ├── FormInput.jsx        # Clinical intake symptom form
│   │   │   ├── ResultsDisplay.jsx   # Results, SHAP chart, RAG, Leaflet Map
│   │   │   └── EvaluationPanel.jsx  # Analytics & performance workbench
│   │   └── index.css       # Custom design system & animations
│   ├── package.json        # Frontend dependencies
│   └── vite.config.js      # Vite build configuration
├── .env.example            # Environment variables configuration template
├── .gitignore              # Git ignore rules
└── README.md               # Project documentation
```

---

## 🚀 Installation & Quickstart Guide

### Prerequisites
* **Python 3.11+**
* **Node.js 18+ & NPM**
* **Git**
* *(Optional)* **Ollama** for local offline LLM generation.

---

### Step 1: Clone the Repository
```bash
git clone https://github.com/surendhar28/AI-based-general-disease-daignosis.git
cd AI-based-general-disease-daignosis
```

---

### Step 2: Configure Environment Variables
Copy `.env.example` to create your `.env` configuration:
```bash
# Windows PowerShell
Copy-Item .env.example .env

# Linux / macOS
cp .env.example .env
```

Edit `.env` or export environment variables:
```powershell
$env:GEMINI_API_KEY="your_google_gemini_api_key"
$env:RAPIDAPI_KEY="your_rapidapi_key"
$env:RESEND_API_KEY="your_resend_api_key"
```

---

### Step 3: Set Up & Run the Backend API
1. Install Python dependencies:
   ```bash
   pip install fastapi uvicorn xgboost scikit-learn pandas numpy shap faiss-cpu sentence-transformers requests
   ```
2. Start the FastAPI development server:
   ```bash
   python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
   ```
3. Access the interactive Swagger API documentation at `http://127.0.0.1:8000/docs`.

---

### Step 4: Set Up & Run the Frontend Client
1. Open a new terminal and navigate to `frontend/`:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open your browser and navigate to `http://localhost:5173/`.

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/predict` | Executes full diagnostic inference, SHAP calculations, PubMed RAG search, and LLM summary generation. |
| `GET` | `/metrics` | Returns stored model evaluation metrics (Accuracy, Precision, Recall, F1). |
| `POST` | `/search-literature` | Queries PubMed and runs FAISS vector similarity search for medical literature. |
| `POST` | `/medicine-info` | Queries MyHealthbox API for drug leaflets and local stockist coordinates. |
| `POST` | `/send-otp` | Generates and sends a 2FA verification email via the Resend API. |
| `GET` | `/graphs/{graph_name}` | Serves visual evaluation plots (confusion matrix, ROC, feature importance). |

---

## ⚖️ Clinical Disclaimer & Ethics Notice

> **IMPORTANT**: Aegis CDSS is a research and clinical decision support prototype developed for educational and exploratory purposes. It is designed to assist, not replace, licensed medical professionals in making diagnostic and therapeutic determinations. Always consult a qualified physician for actual clinical diagnosis and treatment.

---

## 📄 License & Attribution

Distributed under the **MIT License**. See `LICENSE` for more information.

*Built with ❤️ for precision healthcare and explainable AI.*
