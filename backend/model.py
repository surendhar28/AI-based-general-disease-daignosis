import os
import pickle
import numpy as np
import pandas as pd

# Load disease labels and feature names from the metrics configuration
MODEL_DIR = "e:/capstone/models"
XGB_MODEL_PATH = os.path.join(MODEL_DIR, "xgboost_model.pkl")

DISEASES = [
    "Common Cold",
    "Influenza (Flu)",
    "COVID-19",
    "Pneumonia",
    "Bronchitis",
    "Migraine",
    "Tension Headache",
    "GERD (Reflux)",
    "Angina",
    "Food Poisoning",
    "Chronic Fatigue Syndrome",
    "Asthma"
]

FEATURES = [
    "Age",
    "Gender_Female",
    "Gender_Male",
    "Gender_Other",
    "Fever",
    "Cough",
    "Chest Pain",
    "Headache",
    "Fatigue"
]

# Cache model in memory
_model = None

def load_model():
    global _model
    if _model is None:
        if not os.path.exists(XGB_MODEL_PATH):
            raise FileNotFoundError(f"Model file not found at {XGB_MODEL_PATH}. Run train.py first.")
        with open(XGB_MODEL_PATH, "rb") as f:
            _model = pickle.load(f)
    return _model

def preprocess_input(age: int, gender: str, symptoms: list) -> pd.DataFrame:
    # Convert gender to one-hot
    gender = gender.lower()
    gender_female = 1 if gender == "female" else 0
    gender_male = 1 if gender == "male" else 0
    gender_other = 1 if gender not in ["female", "male"] else 0
    
    # Check symptoms
    symptoms_lower = [s.lower() for s in symptoms]
    fever = 1 if "fever" in symptoms_lower else 0
    cough = 1 if "cough" in symptoms_lower else 0
    chest_pain = 1 if "chest pain" in symptoms_lower or "chest_pain" in symptoms_lower else 0
    headache = 1 if "headache" in symptoms_lower else 0
    fatigue = 1 if "fatigue" in symptoms_lower else 0
    
    # Create row
    data = {
        "Age": age,
        "Gender_Female": gender_female,
        "Gender_Male": gender_male,
        "Gender_Other": gender_other,
        "Fever": fever,
        "Cough": cough,
        "Chest Pain": chest_pain,
        "Headache": headache,
        "Fatigue": fatigue
    }
    
    return pd.DataFrame([data], columns=FEATURES)

def predict_top_diseases(age: int, gender: str, symptoms: list) -> list:
    model = load_model()
    X = preprocess_input(age, gender, symptoms)
    
    # Get probability distribution
    probs = model.predict_proba(X)[0]
    
    # Get top 3 indices sorted by probability descending
    top_indices = np.argsort(probs)[::-1][:3]
    
    results = []
    for idx in top_indices:
        results.append({
            "disease": DISEASES[idx],
            "probability": float(probs[idx])
        })
        
    return results
