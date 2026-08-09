"""
Aegis CDSS - End-to-End Pipeline Demonstration Script
======================================================

This script explains the entire system programmatically "as code". It runs the 
complete clinical decision support workflow, showing how patient details are 
fed to the XGBoost classifier, explained via SHAP, enriched with dynamic PubMed 
crawling, filtered through an on-the-fly FAISS vector index, paired with 
MyHealthbox APIs, and summarized using the 3-tier LLM generation stack.

You can execute this script directly from the root directory:
  python -m backend.run_pipeline_demo
or
  python run_pipeline_demo.py
"""

import os
import sys
import json

# Ensure root directory is in python search path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# ---------------------------------------------------------
# IMPORT CDSS BACKEND CORE MODULES
# ---------------------------------------------------------
# ML prediction and dataset structure
from backend.model import predict_top_diseases, DISEASES, FEATURES
# Model explainability via SHAP coefficients
from backend.explain import get_shap_explanation
# Real-time PubMed literature crawl
from backend.nih_api import get_pubmed_evidence_for_diseases
# Dense Sentence Embedding + FAISS search index
from backend.rag import build_and_search_rag
# Medication suggestions via RapidAPI
from backend.myhealthbox_api import search_products
# 3-Tier self-healing LLM generator
from backend.llm import generate_clinical_recommendations

def run_demonstration():
    print("=" * 70)
    print("      AEGIS CLINICAL SUPPORT SYSTEM - END-TO-END PIPELINE DEMO")
    print("=" * 70)

    # ---------------------------------------------------------
    # STEP 1: DEFINE PATIENT INGESTION CASE
    # ---------------------------------------------------------
    # Represents the initial intake screen from FormInput.jsx
    patient_data = {
        "age": 72,
        "gender": "Male",
        "symptoms": ["Chest Pain", "Fever", "Cough", "Fatigue"],
        "medical_history": "Chronic Hypertension, former smoker"
    }
    
    print("\n[Step 1] Ingesting Patient Intake Profile:")
    print(json.dumps(patient_data, indent=2))

    # ---------------------------------------------------------
    # STEP 2: RUN XGBOOST CLASSIFIER INFERENCE
    # ---------------------------------------------------------
    # Evaluates binary inputs and returns top 3 predictions
    print("\n[Step 2] Executing XGBoost Classifier Inference...")
    predictions = predict_top_diseases(
        age=patient_data["age"],
        gender=patient_data["gender"],
        symptoms=patient_data["symptoms"]
    )
    
    print("Top Predicted Conditions:")
    for rank, pred in enumerate(predictions, 1):
        print(f"  {rank}. {pred['disease']} (Confidence: {pred['probability'] * 100:.2f}%)")
        
    primary_disease = predictions[0]["disease"]
    confidence_score = predictions[0]["probability"]

    # ---------------------------------------------------------
    # STEP 3: CALCULATE MODEL EXPLAINABILITY (SHAP VALUES)
    # ---------------------------------------------------------
    # Computes additive contribution scores mapping inputs to predictions
    print(f"\n[Step 3] Computing SHAP TreeExplainer Contributions for '{primary_disease}'...")
    shap_explanation = get_shap_explanation(
        age=patient_data["age"],
        gender=patient_data["gender"],
        symptoms=patient_data["symptoms"],
        target_disease_name=primary_disease
    )
    
    print(f"SHAP Analysis for '{primary_disease}':")
    print(f"  Base Expected Value: {shap_explanation['base_value']:.4f}")
    print("  Feature Contributions (sorted by magnitude):")
    sorted_features = sorted(
        shap_explanation["contributions"].items(), 
        key=lambda item: abs(item[1]), 
        reverse=True
    )
    for feat, val in sorted_features:
        sign = "+" if val >= 0 else ""
        print(f"    {feat:15}: {sign}{val:.4f}")

    # ---------------------------------------------------------
    # STEP 4: CRAWL NIH PUBMED LITERATURE DATA
    # ---------------------------------------------------------
    # Searches and fetches metadata for articles related to the diseases
    print("\n[Step 4] Querying NIH PubMed E-Utilities API for clinical literature...")
    target_search_terms = [p["disease"] for p in predictions[:2]]
    print(f"  Searching terms: {target_search_terms}")
    
    articles = get_pubmed_evidence_for_diseases(target_search_terms)
    print(f"  Successfully gathered {len(articles)} candidate articles (with dynamic backfills).")

    # ---------------------------------------------------------
    # STEP 5: RUN SEMANTIC SEARCH OVER DYNAMIC FAISS RAG INDEX
    # ---------------------------------------------------------
    # Embeds article titles + summaries and indexes them in a local FAISS DB
    print("\n[Step 5] Building On-The-Fly FAISS Index and Performing Semantic Search...")
    query = (
        f"Patient presenting with symptoms: {', '.join(patient_data['symptoms'])}. "
        f"History: {patient_data['medical_history']}."
    )
    
    retrieved_docs = build_and_search_rag(articles, query, top_k=10)
    print(f"  Top 3 Vector Matches for search query: '{query}'")
    for doc in retrieved_docs[:3]:
        print(f"    - Title     : {doc['title']}")
        print(f"      PMID/URL  : {doc['pmid']} | {doc['url']}")
        print(f"      Relevance : {doc['similarity'] * 100:.1f}%")
        print(f"      Source    : {doc['source']} ({doc['pubdate']})")

    # ---------------------------------------------------------
    # STEP 6: SEARCH HEALTHCARE PRODUCTS (MYHEALTHBOX API)
    # ---------------------------------------------------------
    # Retrieves matching FDA/EMA products and maps Indian stockist alternates
    print(f"\n[Step 6] Retrieving Medicine Specifications and Local Stockists for '{primary_disease}'...")
    products = search_products(primary_disease)
    
    print(f"Suggested Products (MyHealthbox):")
    for p in products[:2]:
        print(f"  - Brand Name  : {p['name']}")
        print(f"    NMAN Code   : {p['nman_code']}")
        print(f"    Alternatives: {', '.join(p['alternatives'])}")
        print(f"    Stockists   : {', '.join(p['locations'])}")

    # ---------------------------------------------------------
    # STEP 7: COMPILE 3-TIER CLINICAL REPORT
    # ---------------------------------------------------------
    # Calls LLM endpoints to synthesize predictions, SHAP, and RAG articles
    print("\n[Step 7] Generating Final Clinical Recommendations Summary...")
    report = generate_clinical_recommendations(
        patient_data=patient_data,
        predicted_diseases=predictions,
        retrieved_docs=retrieved_docs
    )
    
    print("\n" + "=" * 70)
    print("                       FINAL DIAGNOSTIC REPORT")
    print("=" * 70)
    print(report)
    print("=" * 70)

if __name__ == "__main__":
    run_demonstration()
