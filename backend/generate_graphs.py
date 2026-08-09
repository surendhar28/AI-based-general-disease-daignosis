import os
import sys
import pickle
import json
import numpy as np
import pandas as pd

# Check dependencies and install if missing
try:
    import matplotlib
    import seaborn
    import sklearn
    import xgboost
except ImportError:
    print("Required visualization packages are missing. Attempting automatic installation...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "matplotlib", "seaborn", "scikit-learn", "xgboost"])
    print("Dependencies successfully installed.")

import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix, roc_curve, auc
from sklearn.preprocessing import label_binarize

# Setup style
plt.style.use('ggplot')
sns.set_theme(style="darkgrid")
# Custom colors for a sleek dark clinical theme
DARK_BG = '#0f172a' # Slate 900
TEXT_COLOR = '#f8fafc' # Slate 50
ACCENT_COLOR = '#6366f1' # Indigo 500

# Constants
DISEASES = [
    "Common Cold", "Influenza (Flu)", "COVID-19", "Pneumonia", "Bronchitis",
    "Migraine", "Tension Headache", "GERD (Reflux)", "Angina", "Food Poisoning",
    "Chronic Fatigue Syndrome", "Asthma"
]
FEATURES = [
    "Age", "Gender_Female", "Gender_Male", "Gender_Other",
    "Fever", "Cough", "Chest Pain", "Headache", "Fatigue"
]

def load_data_and_models():
    dataset_path = "e:/capstone/data/dataset.csv"
    if not os.path.exists(dataset_path):
        print("Dataset not found. Generating synthetic data...")
        from backend.train import train_and_evaluate
        train_and_evaluate()
        
    df = pd.read_csv(dataset_path)
    X = df[FEATURES]
    disease_to_idx = {d: i for i, d in enumerate(DISEASES)}
    y = df["Disease"].map(disease_to_idx)
    
    # Train-test split (reproduce the exact same split)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    # Load models
    xgb_path = "e:/capstone/models/xgboost_model.pkl"
    lr_path = "e:/capstone/models/logistic_model.pkl"
    
    with open(xgb_path, "rb") as f:
        xgb_model = pickle.load(f)
        
    with open(lr_path, "rb") as f:
        lr_model = pickle.load(f)
        
    return X_test, y_test, xgb_model, lr_model

def save_plots(fig, filename):
    # Save to both models/graphs and frontend/public/graphs
    dirs = [
        "e:/capstone/models/graphs",
        "e:/capstone/frontend/public/graphs"
    ]
    for d in dirs:
        os.makedirs(d, exist_ok=True)
        path = os.path.join(d, filename)
        fig.savefig(path, bbox_inches='tight', dpi=150)
        print(f"Saved plot: {path}")

def generate_confusion_matrix(X_test, y_test, xgb_model):
    print("Generating Confusion Matrix...")
    y_pred = xgb_model.predict(X_test)
    cm = confusion_matrix(y_test, y_pred)
    
    fig, ax = plt.subplots(figsize=(10, 8))
    sns.heatmap(
        cm, 
        annot=True, 
        fmt='d', 
        cmap='Blues', 
        xticklabels=DISEASES, 
        yticklabels=DISEASES,
        ax=ax,
        cbar=True
    )
    ax.set_title('XGBoost Multi-Class Confusion Matrix Heatmap', fontsize=14, fontweight='bold', pad=15)
    ax.set_xlabel('Predicted Disease Label', fontsize=12, labelpad=10)
    ax.set_ylabel('True Disease Label', fontsize=12, labelpad=10)
    plt.xticks(rotation=45, ha='right')
    plt.yticks(rotation=0)
    save_plots(fig, "confusion_matrix.png")
    plt.close(fig)

def generate_roc_curves(X_test, y_test, xgb_model):
    print("Generating Multi-Class ROC Curves...")
    # Binarize labels for ROC
    y_test_bin = label_binarize(y_test, classes=list(range(len(DISEASES))))
    y_score = xgb_model.predict_proba(X_test)
    
    fig, ax = plt.subplots(figsize=(10, 8))
    
    # Compute ROC curve and ROC area for each class
    for i, disease_name in enumerate(DISEASES):
        fpr, tpr, _ = roc_curve(y_test_bin[:, i], y_score[:, i])
        roc_auc = auc(fpr, tpr)
        # Plot only top representative ones or all if size permits
        ax.plot(fpr, tpr, label=f'{disease_name} (AUC = {roc_auc:.2f})', linewidth=1.5)
        
    ax.plot([0, 1], [0, 1], 'k--', label='Random Guessing (AUC = 0.50)', linewidth=1.5)
    ax.set_xlim([0.0, 1.0])
    ax.set_ylim([0.0, 1.05])
    ax.set_xlabel('False Positive Rate', fontsize=12, labelpad=10)
    ax.set_ylabel('True Positive Rate', fontsize=12, labelpad=10)
    ax.set_title('XGBoost One-vs-Rest ROC Curves', fontsize=14, fontweight='bold', pad=15)
    ax.legend(loc="lower right", fontsize=9, ncol=2)
    save_plots(fig, "roc_curves.png")
    plt.close(fig)

def generate_feature_importance(xgb_model):
    print("Generating Feature Importance Plot...")
    importances = xgb_model.feature_importances_
    indices = np.argsort(importances)[::-1]
    
    sorted_features = [FEATURES[i].replace('_', ' ') for i in indices]
    sorted_importances = importances[indices]
    
    fig, ax = plt.subplots(figsize=(10, 6))
    
    # Render with custom clinical gradient colors
    colors = sns.color_palette("viridis", len(FEATURES))
    bars = ax.barh(sorted_features[::-1], sorted_importances[::-1], color=colors, height=0.6)
    
    ax.set_title('XGBoost Symptom and Demographic Feature Importance', fontsize=14, fontweight='bold', pad=15)
    ax.set_xlabel('Relative Importance Coefficient', fontsize=12, labelpad=10)
    ax.set_ylabel('Features', fontsize=12, labelpad=10)
    
    # Add values on right side of bars
    for bar in bars:
        width = bar.get_width()
        ax.text(width + 0.005, bar.get_y() + bar.get_height()/2, f'{width:.3f}', 
                va='center', ha='left', fontsize=10, fontweight='bold')
                
    ax.set_xlim(0, max(importances) * 1.15)
    save_plots(fig, "feature_importance.png")
    plt.close(fig)

def generate_model_comparison():
    print("Generating Model Comparison Charts...")
    metrics_path = "e:/capstone/models/metrics.json"
    if not os.path.exists(metrics_path):
        print("Metrics file not found. Run train.py first.")
        return
        
    with open(metrics_path, "r") as f:
        metrics = json.load(f)
        
    xgb = metrics["xgboost"]
    lr = metrics["logistic_regression"]
    
    categories = ['Accuracy', 'Precision', 'Recall', 'F1 Score']
    xgb_scores = [xgb['accuracy'], xgb['precision'], xgb['recall'], xgb['f1_score']]
    lr_scores = [lr['accuracy'], lr['precision'], lr['recall'], lr['f1_score']]
    
    x = np.arange(len(categories))
    width = 0.35
    
    fig, ax = plt.subplots(figsize=(9, 6))
    rects1 = ax.bar(x - width/2, xgb_scores, width, label='XGBoost Classifier', color='#6366f1') # indigo
    rects2 = ax.bar(x + width/2, lr_scores, width, label='Logistic Regression (Baseline)', color='#94a3b8') # slate
    
    ax.set_ylabel('Score (%)', fontsize=12, labelpad=10)
    ax.set_title('Performance Metrics Comparison: XGBoost vs Baseline LR', fontsize=14, fontweight='bold', pad=15)
    ax.set_xticks(x)
    ax.set_xticklabels(categories, fontsize=11)
    ax.set_ylim(0, 1.05)
    ax.legend(loc="lower left")
    
    # Add counts above bars
    def autolabel(rects, label_color):
        for rect in rects:
            height = rect.get_height()
            ax.annotate(f'{height*100:.2f}%',
                        xy=(rect.get_x() + rect.get_width() / 2, height),
                        xytext=(0, 3),  # 3 points vertical offset
                        textcoords="offset points",
                        ha='center', va='bottom', fontsize=9, fontweight='bold', color=label_color)
                        
    autolabel(rects1, '#4f46e5')
    autolabel(rects2, '#475569')
    
    save_plots(fig, "model_comparison.png")
    plt.close(fig)

def main():
    print("=" * 60)
    print("         GENERATING CLINICAL EVALUATION PLOTS AND CHARTS")
    print("=" * 60)
    
    X_test, y_test, xgb_model, lr_model = load_data_and_models()
    
    # Generate graphs
    generate_confusion_matrix(X_test, y_test, xgb_model)
    generate_roc_curves(X_test, y_test, xgb_model)
    generate_feature_importance(xgb_model)
    generate_model_comparison()
    
    print("\nAll evaluation graphs generated successfully!")
    print("=" * 60)

if __name__ == "__main__":
    main()
