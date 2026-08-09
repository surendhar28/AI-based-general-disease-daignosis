import os
import pickle
import numpy as np
import pandas as pd
import shap

from backend.model import load_model, preprocess_input, DISEASES, FEATURES

DATA_PATH = "e:/capstone/data/dataset.csv"
_explainer = None
_background_data = None

def get_explainer():
    global _explainer, _background_data
    if _explainer is None:
        model = load_model()
        if os.path.exists(DATA_PATH):
            df = pd.read_csv(DATA_PATH)
            _background_data = df[FEATURES]
        else:
            # Fallback if dataset.csv doesn't exist
            # Create a small dummy background matrix
            print("Warning: Background dataset not found. Generating default background.")
            _background_data = pd.DataFrame(
                [[45, 0, 1, 0, 0, 0, 0, 0, 0]], 
                columns=FEATURES
            )
            
        # Use TreeExplainer for XGBoost
        _explainer = shap.TreeExplainer(model, data=_background_data)
    return _explainer

def get_shap_explanation(age: int, gender: str, symptoms: list, target_disease_name: str) -> dict:
    """
    Computes SHAP values for the given features, specifically for the target_disease_name class.
    """
    explainer = get_explainer()
    X = preprocess_input(age, gender, symptoms)
    
    # Calculate SHAP values
    shap_values = explainer.shap_values(X)
    
    # Identify index of the target disease
    if target_disease_name in DISEASES:
        disease_idx = DISEASES.index(target_disease_name)
    else:
        disease_idx = 0
        
    # Extract the SHAP values for the chosen disease
    # TreeExplainer on multi-class XGBoost models:
    # SHAP can return a list of arrays (one per class) or a 3D array (num_samples, num_features, num_classes)
    # or (num_samples, num_classes, num_features). Let's extract safely:
    
    selected_shap = None
    
    if isinstance(shap_values, list):
        # List of length num_classes, each element is (num_samples, num_features)
        selected_shap = shap_values[disease_idx][0]
    elif isinstance(shap_values, np.ndarray):
        if len(shap_values.shape) == 3:
            # Shape is (num_samples, num_features, num_classes) or (num_samples, num_classes, num_features)
            # Check where the class dimension matches len(DISEASES)
            if shap_values.shape[2] == len(DISEASES):
                selected_shap = shap_values[0, :, disease_idx]
            else:
                selected_shap = shap_values[0, disease_idx, :]
        elif len(shap_values.shape) == 2:
            # If binary classifier or collapsed multi-class
            selected_shap = shap_values[0]
            
    if selected_shap is None:
        # Final fallback: return random/even contributions
        selected_shap = np.zeros(len(FEATURES))
        
    # Map features to their SHAP values
    explanation = {}
    for i, feature in enumerate(FEATURES):
        val = float(selected_shap[i])
        explanation[feature] = val
        
    # Also get base value
    base_val = 0.0
    if hasattr(explainer, "expected_value"):
        if isinstance(explainer.expected_value, (list, np.ndarray)):
            if len(explainer.expected_value) > disease_idx:
                base_val = float(explainer.expected_value[disease_idx])
        else:
            base_val = float(explainer.expected_value)
            
    return {
        "disease": target_disease_name,
        "base_value": base_val,
        "contributions": explanation
    }
