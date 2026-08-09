# Aegis CDSS: Clinical Decision Support System

Aegis is an intelligence-driven, full-stack clinical decision support system (CDSS) designed to assist clinicians in diagnostic triage, model explainability, real-time medical literature retrieval, and treatment path mapping.

---

## 🌟 Key Features

1. **Precision ML Triage**: Predicts probabilities across 12 target diseases based on patient demographics and symptom checklists using an **XGBoost Classifier** (~82% accuracy).
2. **Interactive Explainability**: Employs **SHAP (SHapley Additive exPlanations)** values mapped to a visual feature contribution chart to help clinicians understand which symptoms contributed to or detracted from a diagnosis.
3. **Real-Time PubMed RAG**: Automatically queries the **NIH PubMed API** for relevant clinical papers, embeds them on-the-fly using `all-MiniLM-L6-v2`, indexes them in an in-memory **FAISS vector database**, and retrieves the most semantically relevant publications.
4. **Self-Healing 3-Tier LLM Generator**: Generates clinical summaries using a hierarchical fallback scheme:
   - **Tier 1**: Google Gemini API (`gemini-3.5-flash` / `gemini-1.5-flash`)
   - **Tier 2**: Local Ollama Server (`LLaMA 3.2`)
   - **Tier 3**: Deterministic Rule-Based Fallback template generator.
5. **Global Medicine & Stockist Mapping**: Connects to the **MyHealthbox API (RapidAPI)** to fetch approved medications, local Indian stockist stores, and downloads official Patient Information Leaflets (PIL/SmPC). Renders locations on an interactive dark-themed **Leaflet.js map**.
6. **Clinician & Patient Gateways**: Secure pathways including 2FA email verification via the **Resend API** for patient portal logins.

---

## 🏗️ System Architecture

The following diagram illustrates the structured layered flow of Aegis components:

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
    %% Frontend to Backend Router
    Form -->|Submit Data| API
    Results <-->|Fetch Results| API
    Eval -->|Fetch Metrics| API

    %% Backend Components to Storage/Models
    ML -.->|Inference| PKL
    SHAP -.->|Background Dist| CSV
    API -.->|Performance Data| METRIC

    %% Backend Components to External APIs
    NIH -->|Query Abstracts| PubMedAPI
    MHB -->|Fetch Product Specs| MHBAPI
    LLM -->|Tier 1 AI Recommendations| GeminiAPI
    LLM -.->|Tier 2 Fallback| OllamaLocal
    OTP -->|Dispatch Emails| ResendAPI

    %% Assigning Classes
    class UI,Form,Results,Eval Frontend;
    class API,ML,SHAP,NIH,RAG,FAISS_DB,MHB,LLM,OTP Backend;
    class CSV,PKL,METRIC Storage;
    class PubMedAPI,MHBAPI,GeminiAPI,OllamaLocal,ResendAPI External;
```

---

## 📂 Project Directory Structure

```text
capstone/
├── backend/
│   ├── main.py             # FastAPI App Server & Pipeline Orchestrator
│   ├── model.py            # Preprocesses inputs and runs XGBoost predictions
│   ├── explain.py          # Computes SHAP coefficients for predictions
│   ├── nih_api.py          # Real-time NIH PubMed API search & fetch client
│   ├── rag.py              # Dynamic FAISS & Sentence Transformers RAG
│   ├── llm.py              # 3-Tier text generator (Gemini -> Ollama -> Fallback)
│   ├── myhealthbox_api.py  # RapidAPI MyHealthbox product & stockist client
│   └── train.py            # Synthesizer, Baseline LR vs XGBoost trainer & evaluator
├── data/
│   └── dataset.csv         # Generated synthetic dataset (3,600 clinical profiles)
├── models/
│   ├── xgboost_model.pkl   # Serialized XGBoost classifier checkpoint
│   ├── logistic_model.pkl  # Serialized baseline Logistic Regression classifier
│   └── metrics.json        # Compiled model evaluation indicators (accuracy, recall, etc.)
└── frontend/               # Vite + React + Tailwind CSS client application
```

---

## 🚀 Installation & Setup

### Prerequisites
* **Python 3.11+**
* **Node.js & NPM**
* **Ollama** *(Optional, for local model execution fallback)*

---

### Step 1: Run the Backend API

1. Navigate to the root directory `e:\capstone`.
2. Start the FastAPI server:
   ```bash
   python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
   ```
3. The server will launch at `http://127.0.0.1:8000`. You can inspect the interactive Swagger API documentation at `http://127.0.0.1:8000/docs`.

*(Note: Pre-trained models are located in `models/`. To re-train models or regenerate the dataset, run `python backend/train.py` from the root directory).*

---

### Step 2: Configure Environment Variables & Keys

#### Google Gemini API (Primary LLM Recommendation)
The system checks for a Gemini API key. Configure it in your environment:
```powershell
$env:GEMINI_API_KEY="your_api_key_here"
```

#### Ollama Setup (Secondary Fallback)
1. Download Ollama and pull the LLaMA 3.2 model:
   ```bash
   ollama pull llama3.2
   ```
2. The server will automatically fallback to Ollama if the Gemini API key is missing or encounters a rate limit.

#### MyHealthbox API Setup (Medication Specs)
To query live product leaflets:
1. Register on [MyHealthbox via RapidAPI](https://rapidapi.com/roblat/api/myhealthbox).
2. Export your key before launching the server:
   ```powershell
   $env:RAPIDAPI_KEY="your_rapidapi_key_here"
   ```

---

### Step 3: Run the Frontend Client

1. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173/` in your browser.

---

## 📖 Further Reading
For a deep dive into the mathematical mechanisms (XGBoost vs. Logistic Regression), SHAP game-theory calculations, Sentence Transformer vector index normalization, and database schemas, check out [PROJECT_EXPLANATION.md](file:///E:/capstone/PROJECT_EXPLANATION.md).

---
*Aegis CDSS © 2026. Designed for clinical decision support.*
