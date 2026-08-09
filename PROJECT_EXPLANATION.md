# Aegis CDSS - End-to-End Project Explanation

Welcome to the comprehensive technical documentation for the **Aegis Clinical Decision Support System (CDSS)**. Aegis is a full-stack, intelligence-driven diagnostic application designed for clinicians and patients. It combines machine learning classifiers, model explainability, real-time medical literature retrieval-augmented generation (RAG), external healthcare product directories, and secure messaging gateways.

This document serves as the absolute blueprint explaining how every component in this repository functions, how data flows through the pipeline, and how the core algorithms operate.

---

## 1. System Architecture Overview

The system is split into two primary layers: a **FastAPI backend** (Python) and a **Vite + React frontend** (JavaScript/Tailwind CSS). The diagram below illustrates how components interact during a single diagnostic lifecycle.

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

## 2. Codebase Directory Map

The directory structure is clean and organized logically:

*   **`backend/`**: Contains the server logic, machine learning pipelines, and integrations.
    *   [`main.py`](file:///E:/capstone/backend/main.py): FastAPI server, API endpoints, Resend OTP dispatcher, and pipeline orchestrator.
    *   [`model.py`](file:///E:/capstone/backend/model.py): Inference engine. Preprocesses inputs and computes probabilities using XGBoost.
    *   [`explain.py`](file:///E:/capstone/backend/explain.py): Computes SHAP explainability values for the patient profile.
    *   [`nih_api.py`](file:///E:/capstone/backend/nih_api.py): Queries the NIH Entrez E-utilities (PubMed) in real-time.
    *   [`rag.py`](file:///E:/capstone/backend/rag.py): Sets up the SentenceTransformer model, builds the temporary FAISS index, and performs semantic search.
    *   [`llm.py`](file:///E:/capstone/backend/llm.py): Generates structured clinical summaries using a 3-tier fallback hierarchy.
    *   [`myhealthbox_api.py`](file:///E:/capstone/backend/myhealthbox_api.py): Integrates MyHealthbox search, drug alternatives, and official leaflet downloads.
    *   [`train.py`](file:///E:/capstone/backend/train.py): Evaluates XGBoost vs. Logistic Regression and compiles model serialization pickles.
*   **`data/`**: Holds clinical files.
    *   `dataset.csv`: Generated synthetic database of 3,600 clinical profiles used for model training.
*   **`models/`**: Stores serialized ML checkpoints.
    *   `xgboost_model.pkl`: Serialized binary classifier for XGBoost.
    *   `logistic_model.pkl`: Serialized baseline Logistic Regression classifier.
    *   `metrics.json`: Evaluated side-by-side performance indexes (accuracy, precision, recall, f1).
*   **`frontend/`**: The reactive client application.
    *   [`src/App.jsx`](file:///E:/capstone/frontend/src/App.jsx): Main router coordinating authentication tabs, intake forms, and result updates.
    *   [`src/components/FormInput.jsx`](file:///E:/capstone/frontend/src/components/FormInput.jsx): Gathers patient ages, genders, history, and symptom checklist.
    *   [`src/components/ResultsDisplay.jsx`](file:///E:/capstone/frontend/src/components/ResultsDisplay.jsx): Draws charts, embeds Leaflet India maps, handles leaflet fetches, and highlights cited papers.
    *   [`src/components/EvaluationPanel.jsx`](file:///E:/capstone/frontend/src/components/EvaluationPanel.jsx): Comparative dashboard comparing models using `metrics.json`.

---

## 3. End-to-End Data Pipeline Flow

When a user triggers a symptom assessment in the UI, the backend runs a multi-step pipeline under a single API call to [`/full-pipeline`](file:///E:/capstone/backend/main.py#L165-L220).

```mermaid
flowchart TD
    Start(["Patient Intake Form"]) -->|Age, Gender, Symptoms, History| PRE["Preprocessing: model.py"]
    PRE -->|Feature Vector: 1x9| XGB["XGBoost Inference: model.pkl"]
    XGB -->|Differential Diagnosis probabilities| SHAP["SHAP TreeExplainer: explain.py"]
    XGB -->|Top 2 Predicted Diseases| PUBMED["PubMed Crawling: nih_api.py"]
    PUBMED -->|Min 12 Article Summaries| EMBED["Sentence Embedding: all-MiniLM-L6-v2"]
    EMBED -->|384-dim Vectors| FAISS[("FAISS IndexFlatIP Database")]
    FAISS -->|Query Match: Cosine Similarity| RAG["RAG Semantic Matcher: rag.py"]
    XGB -->|Top Disease Class| SUGG["Healthcare Products Suggestion: myhealthbox_api.py"]
    SUGG -->|RapidAPI Lookup / Local Alternates| ENRICH["Stockists Enrichment: Apollo/MedPlus/Tata 1mg"]
    RAG -->|Ranked Evidence Context| LLM["3-Tier LLM Generator: llm.py"]
    ENRICH -->|Pharmacy Stock Map Details| LLM
    SHAP -->|Feature Contribution Scores| LLM
    LLM -->|T1: Gemini REST / T2: Ollama LLaMA / T3: Local Rules| REPORT["Unified Diagnostic JSON Payload"]
    REPORT --> End(["ResultsDisplay.jsx Render"])
```

### Step 1: Patient Demographic & Symptom Triage
The patient's age, gender, active symptoms, and optional medical history are collected on the frontend in [`FormInput.jsx`](file:///E:/capstone/frontend/src/components/FormInput.jsx). This object is posted to the backend:
```json
{
  "age": 45,
  "gender": "Female",
  "symptoms": ["Fever", "Cough", "Fatigue"],
  "medical_history": "Hypertension"
}
```

### Step 2: Machine Learning Classification
The backend preprocesses the input in [`model.py` -> `preprocess_input()`](file:///E:/capstone/backend/model.py#L49-L77):
1. Converts the gender field to a one-hot representation (`Gender_Female`, `Gender_Male`, `Gender_Other`).
2. Checks the symptom list to convert active items to binary flags (`Fever`, `Cough`, `Chest Pain`, `Headache`, `Fatigue`).
3. Generates a single-row Pandas DataFrame containing these 9 normalized features.
4. Feeds this DataFrame into the loaded **XGBoost Classifier** (`xgboost_model.pkl`) to obtain the full probability distribution across all 12 target diseases.
5. Sorts the results and returns the top 3 matches to the pipeline.

### Step 3: SHAP Explainability Calculation
To explain the classification decision, the pipeline invokes [`explain.py` -> `get_shap_explanation()`](file:///E:/capstone/backend/explain.py#L33-L94):
1. Loads the background distribution from [`dataset.csv`](file:///E:/capstone/data/dataset.csv).
2. Initializes a `shap.TreeExplainer` on the trained XGBoost model.
3. Computes the raw SHAP contribution coefficients for the patient's specific features against the primary predicted disease class.
4. Maps these values back to the original features to identify which factors increased the model's confidence (positive values) and which decreased it (negative values).

### Step 4: Real-time NIH PubMed Search
The system searches for medical literature using [`nih_api.py` -> `get_pubmed_evidence_for_diseases()`](file:///E:/capstone/backend/nih_api.py#L89-L129):
1. Takes the top 2 predicted disease names and builds a query for each: `{Disease Name}[Title/Abstract] AND (clinical trial[Filter] OR review[Filter])`.
2. Queries the PubMed search utility (`esearch.fcgi`) to retrieve up to 6 article PMIDs per disease.
3. Queries the summary utility (`esummary.fcgi`) using the retrieved PMIDs to crawl paper titles, publication journals, dates, and authors.
4. **Failsafe**: If network issues occur or fewer than 12 articles are returned, it loads from a local mock database (`get_mock_evidence()`) and a general literature pool (`get_general_literature_pool()`) to guarantee a minimum of 12 context documents.

### Step 5: Dynamic FAISS RAG Indexing
To find the most relevant articles for the patient's presentation, [`rag.py` -> `build_and_search_rag()`](file:///E:/capstone/backend/rag.py#L22-L84) indexes the documents:
1. Combines the Title, Journal, and Summary of each retrieved paper into a single text block.
2. Embeds these text blocks into 384-dimensional dense vectors using a cached HuggingFace `SentenceTransformer` model (`all-MiniLM-L6-v2`) running on GPU/CPU.
3. Normalizes these vectors for cosine similarity.
4. Indexes them on-the-fly in a **FAISS Flat Inner Product Index** (`faiss.IndexFlatIP`).
5. Embeds the patient's search query (symptoms + history) and searches the index.
6. Returns the sorted articles with scaled relevance scores (scaled to a user-friendly 60%–99% range).

### Step 6: Medicine Recommendations & India Stockist Maps
Using the primary predicted disease, the system retrieves medication details in [`myhealthbox_api.py` -> `search_products()`](file:///E:/capstone/backend/myhealthbox_api.py#L72-L113):
1. Queries the MyHealthbox Product API on RapidAPI (or falls back to mock records) to suggest matching FDA/EMA-approved products (e.g. Tamiflu for Influenza).
2. Enriches each suggestion with local Indian pharmacy stocking information (e.g. Apollo Pharmacy, MedPlus, Tata 1mg) and generic alternative brands (e.g., Dolo 650, Novamox 500) via [`enrich_product_details()`](file:///E:/capstone/backend/myhealthbox_api.py#L11-L70).
3. The frontend maps these locations using Leaflet.js in [`ResultsDisplay.jsx`](file:///E:/capstone/frontend/src/components/ResultsDisplay.jsx#L86-L167).

### Step 7: 3-Tier LLM Recommendation Generation
Finally, the pipeline passes the patient profile, predicted probabilities, and FAISS-retrieved documents to [`llm.py` -> `generate_clinical_recommendations()`](file:///E:/capstone/backend/llm.py#L72-L153):
*   **Tier 1: Google Gemini API**: Sends a system prompt to Gemini (falling back from `gemini-3.5-flash` down to `gemini-1.5-flash` to handle different key versions) to generate a structured markdown report.
*   **Tier 2: Local Ollama (LLaMA 3.2)**: If Gemini is offline or the key is invalid, it routes the request to a local Ollama service (`http://localhost:11434/api/generate`) using LLaMA 3.2.
*   **Tier 3: Rule-Based Fallback**: If both LLM servers are unreachable, it uses a deterministic offline engine to compile patient details, symptom-pathophysiology correlations, standard treatments, and PubMed citation lists.

---

## 4. Key Components Explained

### 4.1 ML Triage (`backend/train.py` & `backend/model.py`)
Aegis supports 12 target diseases and 9 input features.
*   **Dataset Generation**: [`train.py` -> `generate_synthetic_data()`](file:///E:/capstone/backend/train.py#L59-L104) uses normal and binomial distributions to create 3,600 realistic patient cases. It assigns distinct feature probabilities to each disease (e.g., Migraine features a young mean age, high female ratio, and headache symptom, while Angina features older age, chest pain, and fatigue).
*   **Models Trained**:
    1.  **XGBoost Classifier**: An ensemble of decision trees optimized with a multi-class log loss metric (`eval_metric='mlogloss'`).
    2.  **Logistic Regression**: A baseline model for comparison.
*   **Evaluation Metrics**: Metrics are computed during training and saved to `models/metrics.json` to show the performance improvement of XGBoost over Logistic Regression:
    ```json
    {
        "xgboost": {
            "accuracy": 0.824,
            "precision": 0.835,
            ...
        }
    }
    ```

### 4.2 Explainability (`backend/explain.py`)
Model explainability is powered by SHAP (SHapley Additive exPlanations). Since XGBoost operates as a non-linear ensemble, clinicians need to see *why* the model made its decision.
*   **TreeExplainer**: The system uses `shap.TreeExplainer` on the model with a background data matrix from `dataset.csv`.
*   **Explanation Output**: It maps the calculated SHAP values back to features like `Fever` or `Age`, showing how they influenced the prediction. Positive scores mean the symptom contributed to the prediction, while negative scores mean it reduced the likelihood.

### 4.3 Semantic Search & RAG (`backend/rag.py`)
Instead of using standard keyword search, Aegis uses a vector-based Retrieval-Augmented Generation pipeline:
*   **Vector Database**: Sentence embeddings are generated on-the-fly and indexed in a FAISS Flat Inner Product index. This dynamic vector index runs in-memory and scales relevance calculations using cosine similarity:
    $$\text{Similarity} = \frac{A \cdot B}{\|A\|_2 \|B\|_2}$$
*   **Relevance Scaling**: Raw similarity scores (usually between 0.1 and 0.8) are scaled to a user-friendly percentage (60% to 99%) in [`rag.py`](file:///E:/capstone/backend/rag.py#L76-L80):
    ```python
    scaled_sim = 0.65 + (raw_val - 0.1) * 0.47
    scaled_sim = min(0.99, max(0.60, scaled_sim))
    ```

### 4.4 Multi-Tier LLM Generator (`backend/llm.py`)
To prevent system failures when external APIs are rate-limited or offline, `llm.py` uses a three-tier self-healing generator:

```mermaid
flowchart TD
    Start["Generate Report Request"] --> CheckGemini{"Is Gemini API Key Configured?"}
    CheckGemini -->|Yes| TryGemini["Call Gemini API REST Endpoints"]
    CheckGemini -->|No| TryOllama["Call Local Ollama API: LLaMA 3.2"]
    
    TryGemini -->|Success| ReturnReport["Return Structured Clinical Report"]
    TryGemini -->|Failure| TryOllama
    
    TryOllama -->|Success| ReturnReport
    TryOllama -->|Failure| FallbackEngine["Run Deterministic Rule-Based Generator"]
    
    FallbackEngine --> ReturnReport
```

---

## 5. Security, Doctor, & Patient Portal Gateways

Aegis implements role-based boundaries to ensure clinical confidentiality, prevent unauthorized access to patient data, and protect patients from misinterpreting raw diagnostic statistics.

```mermaid
sequenceDiagram
    autonumber
    actor Clinician
    actor Patient
    participant App as "App.jsx"
    participant Server as "FastAPI Server"
    participant Resend as "Resend Email API"
    
    Note over Clinician, App: Clinician Login Gateway
    Clinician->>App: Enters credentials (email & password)
    App->>App: Grants full clinician dashboard access
    Clinician->>App: Fills intake form & clicks "Evaluate Symptoms"
    App->>Server: Posts data to FastAPI /full-pipeline
    Server-->>App: Returns ML probabilities, SHAP/RAG data
    
    Note over Clinician, App: Patient Portal Publication
    Clinician->>App: Clicks "Publish Prescription"
    App->>Clinician: Prompts for Patient Name & Email
    Clinician->>App: Enters Name & Email
    App->>App: Publishes case to React localStorage log state (locked)
    
    Note over Patient, App: Patient OTP Authentication Gateway
    Patient->>App: Navigates to Patient Portal tab
    Patient->>App: Enters registered Email Address
    App->>Server: Calls FastAPI /send-otp
    Server->>Server: Generates random 6-digit verification code
    Server->>Resend: Posts HTML email payload with OTP
    Resend-->>Patient: Delivers verification email
    
    Patient->>App: Enters code in verification screen
    App->>App: Verifies code matches local state
    App->>Patient: Unlocks patient vault (loads reports & India stockist map)
```

### 5.1 Doctor / Clinician Authentication Gateway
*   **Access Credentials**: For evaluation and developer deployment, the Clinician portal is gated using prefilled credential matching (Email: `dr.surendhar@aegis.org`, Passcode: `••••••••`) inside [`App.jsx`](file:///E:/capstone/frontend/src/App.jsx#L136-L138).
*   **Clinician Privileges**: Once authenticated, the Doctor has absolute access to:
    *   **Clinical Assistant**: Run symptom predictions and trigger differential classifications.
    *   **SHAP Explainability**: Review contribution metrics and raw coordinate forces behind decisions.
    *   **Model Analytics**: View validation accuracy metrics and evaluate comparative ROC/Confusion matrix trends.
    *   **Patient Records**: View and delete patient profiles, read histories, and publish verified prescriptions.

### 5.2 Patient Verification Gateway (OTP Sandbox)
*   **Security Isolation**: To prevent misinterpretation, the frontend blocks patients from accessing clinical developer tabs (like SHAP charts, PubMed RAG logs, and model accuracy panels).
*   **Two-Factor Verification**: Patients can only log in by entering their registered email address. The system triggers a dynamic, 6-digit random verification code generated by the FastAPI server.
*   **Resend Email Gateway**: The code is sent as an HTML email using the **Resend API** (`https://api.resend.com/emails`).
*   **Failsafe Sandbox**: If the API key is not set, the FastAPI server redirects the code output to the terminal shell (`[EMAIL GATEWAY - SIMULATOR]`), displaying a local notification box in the frontend for debugging.

---

## 6. Frontend Layout & Interactive Components

The React interface is styled with a dark-mode palette and includes several custom components:

### 6.1 Patient Intake Form ([`FormInput.jsx`](file:///E:/capstone/frontend/src/components/FormInput.jsx))
*   Provides age validation (1 to 120 years), a gender dropdown, and symptom checkboxes.
*   Includes an optional text area for medical history (e.g. chronic conditions, medication history).

### 6.2 Results Dashboard ([`ResultsDisplay.jsx`](file:///E:/capstone/frontend/src/components/ResultsDisplay.jsx))
Divided into four tab views:
1.  **Report & Treatment**: Displays the markdown clinical report generated by the LLM, showing primary diagnoses, treatments, and medical evidence with inline PubMed links.
2.  **SHAP Explain**: Renders a horizontal bar chart showing positive (amber) and negative (emerald) feature contributions.
3.  **Medicines API**: Lists suggested products with details like country, agency, and code.
    *   **Interactive Leaflet Map**: Clicking on a medicine plots its stocking pharmacies on an interactive dark-themed map centered on India.
    *   **PIL/SmPC Document Downloader**: Fetches patient information leaflets (PIL) or summaries of product characteristics (SmPC) dynamically.
4.  **NIH Evidence**: Lists the PMIDs retrieved via the RAG pipeline along with their similarity rankings.

### 6.3 Evaluation analytics ([`EvaluationPanel.jsx`](file:///E:/capstone/frontend/src/components/EvaluationPanel.jsx))
*   Displays a side-by-side comparison table of the models using `metrics.json`.
*   Shows delta differences (e.g., `+X.XX%`) to highlight the accuracy improvements of XGBoost over Logistic Regression.
*   Lists the active input features and target disease classes for transparency.

---

## 7. Development & Running Guide

### 7.1 Setup Steps
1.  **Start the Backend**:
    From the root directory, start the FastAPI server:
    ```bash
    python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
    ```
2.  **Start the Frontend**:
    Navigate to the frontend folder and run the dev server:
    ```bash
    cd frontend
    npm run dev
    ```
3.  **Access the App**:
    Open `http://localhost:5173` in your browser. The API docs are available at `http://127.0.0.1:8000/docs`.

### 7.2 Configuration Keys
Set these environment variables to enable external integrations:
```powershell
# Set Google Gemini API Key
$env:GEMINI_API_KEY="your-gemini-key"

# Set MyHealthbox RapidAPI Key
$env:RAPIDAPI_KEY="your-rapidapi-key"
```

---

## 8. Deep Technical & Algorithmic Breakdown

This section details the mathematical models, schemas, and configurations that power Aegis CDSS.

### 8.1 Machine Learning Model Mechanics (XGBoost vs. Logistic Regression)
*   **Logistic Regression (Baseline)**: Computes a linear combination of features passed through the sigmoid function to estimate class probabilities. It struggles with non-linear relationships like age thresholds combined with specific symptom groups.
*   **XGBoost Classifier (Primary)**: An ensemble of gradient-boosted decision trees. It models complex feature interactions (e.g., how the impact of `Chest Pain` shifts drastically depending on whether the `Age` is under 20 (Asthma) or over 70 (Angina)).
*   **Hyperparameter Configuration**:
    *   `n_estimators=250`: Builds 250 sequential trees to minimize loss.
    *   `max_depth=6`: Sets the maximum depth of each tree to capture up to 6-way feature interactions while preventing overfitting.
    *   `learning_rate=0.05`: Step size shrinkage used to prevent overfitting.
    *   `subsample=0.8`, `colsample_bytree=0.8`: Randomly samples 80% of rows and columns per tree to improve generalization.
*   **Data Generation Mechanics**: The synthetic dataset generator in [`train.py`](file:///E:/capstone/backend/train.py#L59-L104) uses normal (Gaussian) distributions for patient age:
    $$Age \sim \text{Clip}(\mathcal{N}(\mu_{age}, \sigma^2_{age}), 1, 95)$$
    Symptoms are generated using binomial distribution probability weights ($p_{symptom}$) defined for each disease class. For example, the probability of fever in Influenza is $p=0.98$, while in food poisoning it is $p=0.85$.

### 8.2 SHAP Explainability Mathematics
Clinicians must be able to audit machine learning decisions. Aegis uses SHAP, a game-theoretic approach that assigns each feature an importance value for a given prediction.

```mermaid
flowchart LR
    Base["Base Value / Model Intercept: 0.125"] -->|Fever +0.24| Node1["Intermediate Log-Odds"]
    Node1 -->|Chest Pain +0.68| Node2["Intermediate Log-Odds"]
    Node2 -->|Age -0.15| Output["Final Log-Odds Prediction: 0.895"]
```

*   **The Shapley Value Formula**: The contribution of feature $i$ is calculated as the weighted average of marginal contributions across all possible feature subsets:
    $$\phi_i(v) = \sum_{S \subseteq N \setminus \{i\}} \frac{|S|!(|N| - |S| - 1)!}{|N|!} \left[ v(S \cup \{i\}) - v(S) \right]$$
    Where:
    *   $N$ is the set of all input features.
    *   $S$ is a subset of features excluding feature $i$.
    *   $v(S)$ is the expected model output when conditioned only on features in $S$.
*   **TreeExplainer Optimization**: Inside [`explain.py`](file:///E:/capstone/backend/explain.py#L30-L31), `shap.TreeExplainer` optimizes this process. Instead of evaluating all $2^{|N|}$ feature subsets, it recursively calculates conditional expectations along tree decision paths in $O(T L D^2)$ time (where $T$ is the number of trees, $L$ is the max leaves, and $D$ is the max depth).

### 8.3 Sentence Transformer & FAISS Vector Search
The RAG pipeline retrieves relevant medical context by comparing semantic vector embeddings of articles with the patient's symptoms.

```mermaid
flowchart TD
    Doc["12 PubMed Summaries"] -->|Sentence Transformer Encoder| Vecs["12 Vector Spaces: 384 dimensions"]
    Vecs -->|L2 Unit Length Normalization| FAISS_ADD["FAISS IndexFlatIP Database"]
    Query["Query: Patient Symptoms + History"] -->|Sentence Transformer Encoder| QVec["Normalized Query Vector"]
    QVec -->|Inner Product Dot multiplication| FAISS_SEARCH["FAISS Index Search"]
    FAISS_SEARCH -->|Top 10 Matches| Sort["Cosine Similarity Ranking: scaled 60-99%"]
```

*   **Sentence Embeddings (MiniLM)**: Aegis uses the `all-MiniLM-L6-v2` transformer model. It encodes text blocks into a 384-dimensional dense vector space. This model compresses large language models into 6 layers with 12 self-attention heads, striking a balance between latency and semantic precision.
*   **Cosine Similarity**: Document vectors ($\vec{u}$) and patient query vectors ($\vec{v}$) are normalized to unit length ($L_2$ norm = 1). Cosine similarity then simplifies to the inner product of the vectors:
    $$\text{Similarity}(\vec{u}, \vec{v}) = \frac{\vec{u} \cdot \vec{v}}{\|\vec{u}\|_2 \|\vec{v}\|_2} = \sum_{k=1}^{384} u_k v_k$$
*   **FAISS Inner Product Index**: In [`rag.py`](file:///E:/capstone/backend/rag.py#L54-L55), the vectors are indexed using `faiss.IndexFlatIP`. This index performs flat brute-force search by calculating inner products across all candidate documents, running in $O(M \cdot d)$ time (where $M$ is the number of articles and $d=384$).

### 8.4 Self-Healing Three-Tier LLM Architecture
The generation of clinical summaries in [`llm.py`](file:///E:/capstone/backend/llm.py) is structured with three fallback tiers to ensure reliability:
1.  **Tier 1: Google Gemini API REST Call**: Sends requests using HTTPS POST. If a timeout occurs or the key is invalid, the exception is caught, triggering the next tier.
2.  **Tier 2: Local Ollama (LLaMA 3.2)**: Sends a loopback POST request to the local Ollama daemon at `http://localhost:11434/api/generate`.
3.  **Tier 3: Offline Template Compiler**: If both services fail, the offline rules engine compiles a structured report. It correlates symptom strings (e.g., mapping `"fever"` to `"Fever indicates active immune response"`) and interpolates pre-defined drug guidelines.

### 8.5 LocalStorage JSON Schema
Patient records and published prescriptions are persisted in the browser's `localStorage` under the key `aegis_prescriptions`. The JSON structure supports multiple check-ups per patient:
```json
[
  {
    "id": "patient_1718449000000",
    "patientName": "Surendhar",
    "patientEmail": "dr.surendhar@aegis.org",
    "age": 25,
    "gender": "Male",
    "history": [
      {
        "id": "checkup_1718449012000",
        "date": "2026-06-15T04:30:00Z",
        "predicted_diseases": [
          { "disease": "Influenza (Flu)", "probability": 0.84 }
        ],
        "confidence_score": 0.84,
        "treatment": [
          "Rest, hydration, and symptom management",
          "Paracetamol 650mg for body aches"
        ],
        "explanation": "### 1. Clinical Explanation\n- **Profile**: 25-year-old Male...",
        "evidence": [
          {
            "title": "Antiviral Agents for the Treatment of Influenza",
            "pmid": "30153835",
            "url": "https://pubmed.ncbi.nlm.nih.gov/30153835/",
            "similarity": 0.94
          }
        ],
        "medicine_products": [
          {
            "name": "TAMIFLU (OSELTAMIVIR PHOSPHATE)",
            "nman_code": "eu_hum_EMEA_H_C_000471",
            "country": "US",
            "agency": "FDA",
            "locations": ["Apollo Pharmacy, Chennai", "MedPlus, Mumbai"],
            "alternatives": ["Antiflu 75mg"]
          }
        ]
      }
    ]
  }
]
```

### 8.6 Leaflet.js Mapping Architecture
Pharmacy stock maps are rendered using Leaflet.js in [`ResultsDisplay.jsx`](file:///E:/capstone/frontend/src/components/ResultsDisplay.jsx#L86-L167):
*   **Tile Layer**: Integrates the CartoDB Dark Matter tile layer for a cohesive dark-mode aesthetic:
    `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`
*   **Icon Asset Resolution**: Bypasses React bundling issues by pointing directly to CDN-hosted Leaflet markers:
    ```javascript
    const customIcon = window.L.icon({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41]
    });
    ```
*   **Coordinate Lookup**: Geocodes city names dynamically to drop markers in India:
    `Chennai` $\rightarrow$ `[13.0827, 80.2707]`, `Bengaluru` $\rightarrow$ `[12.9716, 77.5946]`, etc. It then auto-fits the map bounds to show all active markers.

---
*Aegis CDSS © 2026. Designed for clinical decision support.*

