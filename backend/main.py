import os
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Import local modules
from backend.rag import build_and_search_rag
from backend.model import predict_top_diseases, DISEASES, FEATURES
from backend.explain import get_shap_explanation
from backend.nih_api import get_pubmed_evidence_for_diseases, search_pubmed_articles, fetch_article_details
from backend.llm import generate_clinical_recommendations
from backend.myhealthbox_api import search_products, get_product_documents

app = FastAPI(
    title="Clinical Decision Support System (CDSS) API",
    description="API for disease prediction, SHAP explanation, NIH PubMed RAG search, and MyHealthbox medicine products search.",
    version="1.1.0"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Models for API validation
class PatientData(BaseModel):
    age: int = Field(..., ge=1, le=120, description="Age of the patient")
    gender: str = Field(..., description="Gender of the patient: Male, Female, Other")
    symptoms: list[str] = Field(..., description="List of patient symptoms")
    medical_history: str = Field("", description="Optional medical history text")

class ExplainRequest(BaseModel):
    age: int
    gender: str
    symptoms: list[str]
    target_disease: str

class SearchRequest(BaseModel):
    disease: str

class FetchRequest(BaseModel):
    pmids: list[str]
    disease: str = "Medical Condition"

class RagRequest(BaseModel):
    articles: list[dict]
    query: str

class GenerateRequest(BaseModel):
    patient_data: PatientData
    predicted_diseases: list[dict]
    retrieved_docs: list[dict]

class MyHealthboxSearchRequest(BaseModel):
    query: str

class MyHealthboxDocRequest(BaseModel):
    nman_code: str

# Helper function to parse treatment bullets from LLM markdown
def extract_treatments_from_markdown(markdown_text: str) -> list[str]:
    treatments = []
    lines = markdown_text.split("\n")
    in_treatment_section = False
    
    for line in lines:
        cleaned = line.strip()
        if "### 2." in cleaned or "Treatment Options" in cleaned:
            in_treatment_section = True
            continue
        elif "### 3." in cleaned or "Medical Evidence Summary" in cleaned:
            in_treatment_section = False
            
        if in_treatment_section:
            if cleaned.startswith("- ") or cleaned.startswith("* "):
                treatments.append(cleaned[2:])
            elif cleaned.startswith("1. ") or cleaned.startswith("2. ") or cleaned.startswith("3. "):
                treatments.append(cleaned[3:])
                
    # If parsing failed to find anything, return a default list
    if not treatments:
        treatments = ["Consult a physician for a formal diagnosis.", "Review the retrieved NIH guidelines in the Evidence tab."]
        
    return treatments

# FastAPI Endpoints

@app.get("/")
def read_root():
    return {"message": "Welcome to the CDSS API. Access /docs for swagger documentation."}

@app.post("/predict")
def predict(data: PatientData):
    try:
        predictions = predict_top_diseases(data.age, data.gender, data.symptoms)
        return {"predicted_diseases": predictions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/explain")
def explain(req: ExplainRequest):
    try:
        explanation = get_shap_explanation(req.age, req.gender, req.symptoms, req.target_disease)
        return explanation
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/nih-search")
def nih_search(req: SearchRequest):
    try:
        pmids = search_pubmed_articles(req.disease)
        return {"pmids": pmids}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/nih-fetch")
def nih_fetch(req: FetchRequest):
    try:
        articles = fetch_article_details(req.pmids, req.disease)
        return {"articles": articles}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/rag")
def rag(req: RagRequest):
    try:
        results = build_and_search_rag(req.articles, req.query)
        return {"retrieved_documents": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate")
def generate(req: GenerateRequest):
    try:
        report = generate_clinical_recommendations(
            req.patient_data.dict(),
            req.predicted_diseases,
            req.retrieved_docs
        )
        return {"report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/myhealthbox-search")
def myhealthbox_search(req: MyHealthboxSearchRequest):
    try:
        products = search_products(req.query)
        return {"products": products}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/myhealthbox-documents")
def myhealthbox_docs(req: MyHealthboxDocRequest):
    try:
        docs = get_product_documents(req.nman_code)
        return {"documents": docs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/full-pipeline")
def full_pipeline(data: PatientData):
    """
    Executes the entire clinical support pipeline in a single API call.
    Integrates XGBoost predictions, SHAP explainers, PubMed RAG articles,
    and MyHealthbox medicine/product suggestions.
    """
    try:
        # Step 1: Predict diseases
        predictions = predict_top_diseases(data.age, data.gender, data.symptoms)
        if not predictions:
            raise ValueError("No predictions returned from the model.")
            
        top_disease = predictions[0]["disease"]
        confidence_score = float(predictions[0]["probability"])
        
        # Step 2: Compute SHAP explanation for the top disease
        shap_explanation = get_shap_explanation(data.age, data.gender, data.symptoms, top_disease)
        
        # Step 3: Fetch articles from NIH for predicted conditions
        predicted_names = [p["disease"] for p in predictions[:2]]
        nih_articles = get_pubmed_evidence_for_diseases(predicted_names)
        
        # Step 4: RAG search on fetched articles using patient query
        query = f"Patient presenting with symptoms: {', '.join(data.symptoms)}. History: {data.medical_history}."
        retrieved_docs = build_and_search_rag(nih_articles, query, top_k=10)
        
        # Step 5: Fetch suggested products and medicines from MyHealthbox
        medicine_products = search_products(top_disease)
        
        # Step 6: Generate LLM Recommendations
        report = generate_clinical_recommendations(
            data.dict(),
            predictions,
            retrieved_docs
        )
        
        # Parse treatments from report
        treatments = extract_treatments_from_markdown(report)
        
        # Return unified payload
        return {
            "predicted_diseases": predictions,
            "treatment": treatments,
            "explanation": report,
            "evidence": retrieved_docs,
            "confidence_score": confidence_score,
            "shap": shap_explanation,
            "medicine_products": medicine_products
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

class OtpRequest(BaseModel):
    email: str
    otp: str

@app.post("/send-otp")
def send_otp(data: OtpRequest):
    import requests
    email = data.email.strip().lower()
    otp = data.otp.strip()
    
    resend_key = os.environ.get("RESEND_API_KEY", "")
    resend_url = "https://api.resend.com/emails"
    
    headers = {
        "Authorization": f"Bearer {resend_key}",
        "Content-Type": "application/json"
    }
    
    message_body = f"AEGIS CDSS: Your patient verification code is {otp}. Valid for 5 minutes."
    
    payload = {
        "from": "Aegis CDSS <onboarding@resend.dev>",
        "to": email,
        "subject": "🔑 Aegis CDSS Verification Code",
        "html": f"""
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #f8fafc; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
            <div style="text-align: center; margin-bottom: 20px;">
                <span style="font-size: 28px; font-weight: bold; background: linear-gradient(to right, #6366f1, #06b6d4); -webkit-background-clip: text; color: #4f46e5; letter-spacing: -0.5px;">Aegis CDSS</span>
                <p style="font-size: 10px; color: #818cf8; font-weight: bold; text-transform: uppercase; letter-spacing: 1.5px; margin: 4px 0 0 0;">Intelligence-Driven Diagnostics</p>
            </div>
            
            <h3 style="color: #1e293b; font-size: 16px; font-weight: 800; margin-top: 0; text-align: center;">Verify Your Identity</h3>
            
            <p style="font-size: 13px; color: #475569; line-height: 1.6; text-align: center; margin-top: 15px;">
                Hello, <br/>
                Please use the following 6-digit verification code to log in and view your clinical report.
            </p>
            
            <div style="background-color: #f1f5f9; border-radius: 12px; padding: 20px; text-align: center; margin: 25px 0; border: 1px solid #cbd5e1;">
                <span style="font-size: 32px; font-weight: 900; font-family: monospace; letter-spacing: 6px; color: #4f46e5;">{otp}</span>
            </div>
            
            <p style="font-size: 11px; color: #94a3b8; text-align: center; margin-bottom: 0; line-height: 1.5; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                This code is valid for 5 minutes. If you did not make this request, you can safely ignore this email.<br/><br/>
                <em>Note: Since we are in developer sandbox mode, the email will be successfully dispatched only to your verified Resend account email list.</em>
            </p>
        </div>
        """
    }
    
    sent_real = False
    error_detail = None
    
    try:
        res = requests.post(resend_url, json=payload, headers=headers, timeout=8)
        if res.status_code in [200, 201]:
            sent_real = True
        else:
            error_detail = f"Resend HTTP {res.status_code}: {res.text}"
    except Exception as e:
        error_detail = f"Resend exception: {str(e)}"
        
    if sent_real:
        print(f"\n[EMAIL GATEWAY] Successfully sent OTP email via Resend to {email}.")
    else:
        print(f"\n[EMAIL GATEWAY - SIMULATOR]")
        print(f"  [SIMULATED EMAIL] Destination: {email}")
        print(f"  [SIMULATED EMAIL] Content: {message_body}")
        if error_detail:
            print(f"  [EMAIL GATEWAY WARNING] Attempted Resend email delivery failed: {error_detail}")
            
    return {
        "success": True,
        "sent_real": sent_real,
        "provider": "Resend",
        "simulated": not sent_real,
        "error_detail": error_detail
    }

@app.get("/evaluation")
def evaluation():
    metrics_path = "e:/capstone/models/metrics.json"
    if not os.path.exists(metrics_path):
        raise HTTPException(status_code=404, detail="Evaluation metrics not found. Run training script first.")
    with open(metrics_path, "r") as f:
        metrics = json.load(f)
    return metrics

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)

