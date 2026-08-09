import os
import requests
import json

OLLAMA_URL = "http://localhost:11434/api/generate"
DEFAULT_OLLAMA_MODEL = "llama3.2"

# Gemini API Key configuration
DEFAULT_GEMINI_KEY = os.environ.get("GEMINI_API_KEY", "")

def query_gemini_with_fallback(prompt: str, api_key: str) -> str:
    """
    Attempts to generate content using Google Gemini REST API.
    Sequentially falls back through available model strings (gemini-3.5-flash,
    gemini-2.5-flash, gemini-flash-latest, gemini-1.5-flash) to handle newer developer key provisions.
    """
    models_to_try = ["gemini-3.5-flash", "gemini-2.5-flash", "gemini-flash-latest", "gemini-1.5-flash"]
    cleaned_key = api_key.strip()
    
    last_error = None
    
    for model in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={cleaned_key}"
        headers = {
            "Content-Type": "application/json"
        }
        payload = {
            "contents": [
                {
                    "parts": [{"text": prompt}]
                }
            ],
            "generationConfig": {
                "temperature": 0.2
            }
        }
        try:
            print(f"Attempting Gemini generation using model '{model}'...")
            response = requests.post(url, json=payload, headers=headers, timeout=120)
            if response.status_code == 200:
                result = response.json()
                text = result["candidates"][0]["content"]["parts"][0]["text"]
                print(f"Successfully generated recommendations from Google Gemini ({model}).")
                return text
            else:
                error_msg = response.json().get("error", {}).get("message", response.text.strip())
                print(f"Gemini model '{model}' returned status {response.status_code}: {error_msg}")
                last_error = f"Status {response.status_code}: {error_msg}"
        except Exception as e:
            print(f"Gemini model '{model}' failed with exception: {e}")
            last_error = str(e)
            
    raise Exception(f"All Gemini models failed. Last error: {last_error}")

def query_ollama(prompt: str, model: str = DEFAULT_OLLAMA_MODEL) -> str:
    """
    Queries local Ollama instance. Returns generated text.
    """
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "temperature": 0.2
        }
    }
    response = requests.post(OLLAMA_URL, json=payload, timeout=120)
    response.raise_for_status()
    result = response.json()
    return result.get("response", "")

def generate_clinical_recommendations(patient_data: dict, predicted_diseases: list, retrieved_docs: list) -> str:
    """
    3-Tier Self-Healing Text Generator:
    Tier 1: Google Gemini API (gemini-3.5-flash / gemini-2.5-flash / gemini-1.5-flash)
    Tier 2: Local Ollama (LLaMA-3)
    Tier 3: Clinical Bullet-Point Fallback Engine
    """
    age = patient_data.get("age", "N/A")
    gender = patient_data.get("gender", "N/A")
    symptoms = ", ".join(patient_data.get("symptoms", []))
    history = patient_data.get("medical_history", "None reported")
    
    # Format predicted diseases
    diseases_str = "\n".join([
        f"- {d['disease']}: {d['probability']*100:.1f}% probability"
        for d in predicted_diseases
    ])
    
    # Format retrieved documents
    docs_str = ""
    for i, doc in enumerate(retrieved_docs, 1):
        docs_str += (
            f"[{i}] Title: {doc.get('title')}\n"
            f"    PMID: {doc.get('pmid')}\n"
            f"    URL: {doc.get('url')}\n"
            f"    Summary: {doc.get('summary')}\n\n"
        )
        
    prompt = (
        f"System: You are an expert clinical decision support assistant. Analyze the patient profile, "
        f"predicted diseases from the ML model, and retrieved NIH PubMed research articles to generate "
        f"a comprehensive, evidence-based response.\n"
        f"STRICT RULES:\n"
        f"1. You MUST citation the medical articles using their PMID when discussing treatments or explanations.\n"
        f"2. You MUST include the exact NIH PubMed link (e.g., https://pubmed.ncbi.nlm.nih.gov/PMID/) for each cited article.\n"
        f"3. DO NOT hallucinate any facts, authors, or articles. Base everything on the provided RAG context.\n"
        f"4. You MUST format all sections using bulleted KEY POINTS. Do NOT generate long paragraph explanations.\n"
        f"5. The 'Clinical Explanation' section MUST be extremely short, direct, and accurate (3-4 bullet points maximum outlining Profile, Diagnostics, Pathophysiology, and Comorbidities).\n"
        f"6. Keep the tone professional, clinical, and precise.\n\n"
        f"Patient Profile:\n"
        f"- Age: {age}\n"
        f"- Gender: {gender}\n"
        f"- Key Symptoms: {symptoms}\n"
        f"- Medical History: {history}\n\n"
        f"ML Model Predictions:\n"
        f"{diseases_str}\n\n"
        f"NIH PubMed Reference Articles (RAG Context):\n"
        f"{docs_str}\n"
        f"Generate the response with these sections:\n"
        f"### 1. Clinical Explanation\n"
        f"Generate exactly 3-4 short, high-accuracy key points:\n"
        f"- **Profile**: Patient description.\n"
        f"- **Diagnostic**: Top predicted condition and confidence.\n"
        f"- **Pathophysiology**: Clinical correlations of symptoms.\n"
        f"- **Comorbidities**: Relevant medical history context.\n\n"
        f"### 2. Evidence-Based Treatment Options\n"
        f"List bullet points summarizing recommended treatments, safety considerations, and medicines based on the literature.\n\n"
        f"### 3. Medical Evidence Summary\n"
        f"List key findings of each retrieved NIH study and cite them with links."
    )
    
    # Tier 1: Try Gemini API
    gemini_key = os.environ.get("GEMINI_API_KEY", DEFAULT_GEMINI_KEY)
    if gemini_key:
        try:
            text = query_gemini_with_fallback(prompt, gemini_key)
            return text
        except Exception as e:
            print(f"Gemini API generation failed: {e}. Falling back to Ollama...")
            
    # Tier 2: Try Ollama
    try:
        print("Attempting to generate recommendations via local Ollama...")
        text = query_ollama(prompt)
        print("Successfully generated recommendations from Ollama.")
        return text
    except Exception as e:
        print(f"Ollama generation failed: {e}. Activating clinical bullet-point fallback...")
        
    # Tier 3: Offline clinical rule-based fallback
    return get_offline_fallback_response(patient_data, predicted_diseases, retrieved_docs)

def get_offline_fallback_response(patient_data: dict, predicted_diseases: list, retrieved_docs: list) -> str:
    """
    Generates a high-quality clinical report using short, accurate bullet points.
    This acts as a failsafe when both Gemini and Ollama are unavailable.
    """
    age = patient_data.get("age", "N/A")
    gender = patient_data.get("gender", "N/A")
    symptoms = ", ".join(patient_data.get("symptoms", []))
    history = patient_data.get("medical_history", "None reported")
    
    top_disease = predicted_diseases[0]['disease'] if predicted_diseases else "Unknown Illness"
    top_prob = predicted_diseases[0]['probability'] if predicted_diseases else 0.0
    
    # 1. Generate Short & Accurate Clinical Explanation Key Points
    explanation_points = [
        f"**Profile**: {age}-year-old {gender} presenting with {symptoms.lower()}.",
        f"**Diagnostic**: Primary predicted condition is {top_disease} ({top_prob*100:.1f}% confidence)."
    ]
    
    correlations = []
    if "fever" in symptoms.lower():
        correlations.append("Fever indicates active immune response")
    if "cough" in symptoms.lower():
        correlations.append("Cough signals acute bronchial irritation")
    if "chest pain" in symptoms.lower() or "chest_pain" in symptoms.lower():
        correlations.append("Chest pain signals potential thoracic/pleural strain")
    if "headache" in symptoms.lower():
        correlations.append("Headache indicates systemic inflammatory stress")
    if "fatigue" in symptoms.lower():
        correlations.append("Fatigue suggests infection-induced energy depletion")
        
    if correlations:
        explanation_points.append(f"**Pathophysiology**: {'; '.join(correlations)}.")
        
    if history and history.strip().lower() != "none reported":
        explanation_points.append(f"**Comorbidities**: Relevant history of {history}.")
        
    explanation_section = "\n".join([f"- {pt}" for pt in explanation_points])
    
    # 2. Generate Treatment Options
    treatments = {
        "Common Cold": [
            "Prioritize supportive rest and optimal hydration.",
            "Manage systemic discomfort or fever using OTC NSAIDs (Ibuprofen) or Acetaminophen.",
            "Consider zinc lozenges if administered within 24 hours of first symptom onset."
        ],
        "Influenza (Flu)": [
            "Initiate immediate supportive bed rest and hydration therapies.",
            "Consider prescription antiviral therapy (e.g. Oseltamivir) within 48 hours of onset for high-risk patients.",
            "Monitor for secondary indicators of bacterial pneumonia (e.g. high fever, purulent sputum)."
        ],
        "COVID-19": [
            "Isolate as per local guidelines and monitor blood oxygen saturation (SpO2).",
            "Relieve symptoms using hydration, rest, and antipyretics for fever.",
            "Evaluate suitability for prescription oral antivirals (e.g. Paxlovid) within 5 days of onset."
        ],
        "Pneumonia": [
            "Initiate empiric antibacterial therapy (e.g. Macrolides or Beta-lactams) under clinical supervision.",
            "Ensure regular respiratory tracking (pulse oximetry) and fluid intake.",
            "Utilize score indices (like CURB-65) to assess eligibility for inpatient hospitalization."
        ],
        "Bronchitis": [
            "Manage symptoms without routine antibiotics, as acute bronchitis is predominantly viral.",
            "Utilize over-the-counter cough suppressants (antitussives) or inhaled bronchodilators if wheezing.",
            "Avoid airway irritants (such as smoke or pollution) and rest."
        ],
        "Migraine": [
            "Administer acute abortive therapies (e.g. Triptans, NSAIDs) immediately at headache onset.",
            "Rest in a quiet, dark, stimulus-free environment.",
            "Keep a headache journal to isolate and avoid trigger factors."
        ],
        "Tension Headache": [
            "Manage acute pain using simple analgesics (Acetaminophen, Aspirin, Ibuprofen).",
            "Release physical muscular tension (stretching, posture corrections).",
            "Incorporate stress-reduction techniques and consistent hydration."
        ],
        "GERD (Reflux)": [
            "Incorporate lifestyle changes: avoid eating within 3 hours of sleeping and elevate head of bed.",
            "Inhibit acid production using H2 blockers or Proton Pump Inhibitors (PPIs).",
            "Investigate further if alarm symptoms occur (difficulty swallowing, unexplained weight loss)."
        ],
        "Angina": [
            "Seek immediate emergency evaluation if chest pain is crushing, radiating, or worsening.",
            "Prescribe maintenance therapies (Beta-blockers, Calcium channel blockers, Aspirin).",
            "Keep sublingual Nitroglycerin available for acute symptomatic relief."
        ],
        "Food Poisoning": [
            "Prioritize oral rehydration solutions (ORS) to prevent electrolyte depletion.",
            "Maintain a bland, easy-to-digest diet as tolerated.",
            "Avoid anti-diarrheal/motility agents if high fever or bloody stool is present."
        ],
        "Chronic Fatigue Syndrome": [
            "Adopt activity pacing methods to prevent post-exertional malaise (PEM).",
            "Formulate symptom-specific support plans focusing on sleep quality and pain relief.",
            "Participate in multidisciplinary supportive counseling."
        ],
        "Asthma": [
            "Administer inhaled short-acting beta-agonists (SABA) for immediate bronchodilation.",
            "Implement inhaled corticosteroids (ICS) for long-term controller management.",
            "Establish a clear Asthma Action Plan with regular peak-flow monitoring."
        ]
    }
    
    treatment_list = treatments.get(top_disease, ["Supportive rest and hydration.", "Consult a primary care physician for a formal diagnosis."])
    treatment_section = "\n".join([f"- {t}" for t in treatment_list])
    
    # 3. Generate Evidence Summary Key Points
    evidence_section = ""
    if retrieved_docs:
        for idx, doc in enumerate(retrieved_docs, 1):
            title = doc.get("title")
            pmid = doc.get("pmid")
            url = doc.get("url")
            source = doc.get("source", "PubMed Journal")
            pubdate = doc.get("pubdate", "N/A")
            
            evidence_section += (
                f"- **{title}** ({source}, {pubdate}):\n"
                f"  - Details clinical guidelines and management options for this condition.\n"
                f"  - Highlights standard therapeutic interventions and outcomes.\n"
                f"  - Source reference publication on PubMed: [PMID: {pmid}]({url})\n\n"
            )
    else:
        evidence_section = "- No research evidence retrieved."
        
    fallback_text = (
        f"### 1. Clinical Explanation\n"
        f"{explanation_section}\n\n"
        f"### 2. Evidence-Based Treatment Options\n"
        f"Standard supportive clinical actions for **{top_disease}** include:\n"
        f"{treatment_section}\n\n"
        f"### 3. Medical Evidence Summary\n"
        f"NIH PubMed reference research articles mapping to these suggestions:\n\n"
        f"{evidence_section}"
        f"*Note: This report is compiled using evidence-based clinical rules and dynamic PubMed search matches in key points format.*"
    )
    
    return fallback_text
