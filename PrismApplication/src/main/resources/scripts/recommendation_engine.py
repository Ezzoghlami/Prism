import os
import sys
import json
import pandas as pd
import numpy as np
import joblib
import re
import warnings
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from scipy.sparse import hstack

warnings.filterwarnings('ignore')

# Paths (Absolute relative to the script location)
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(SCRIPT_DIR, 'stage_match_model.pkl')
VECTORIZER_PATH = os.path.join(SCRIPT_DIR, 'tfidf_vectorizer.pkl')
TRAINING_DATA_PATH = os.path.join(SCRIPT_DIR, 'training_data.csv')
TOP_KEYWORDS_PATH = os.path.join(SCRIPT_DIR, 'top_keywords.json')

def clean_text(text):
    if not text or pd.isna(text): return ""
    text = str(text).lower()
    text = re.sub(r'[,;:!?"\'\(\)\[\]\{\}\\\/]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def train_model():
    """ Trains the model and extracts top keywords from matched jobs in training_data.csv """
    if not os.path.exists(TRAINING_DATA_PATH):
        return "Error: training_data.csv not found."

    df = pd.read_csv(TRAINING_DATA_PATH)
    df['profile_text'] = df.apply(lambda x: clean_text(f"{x['skills']} {x['filiere']} {x['specialite']}"), axis=1)
    df['job_text'] = df.apply(lambda x: clean_text(f"{x['job_title']} {x['job_desc']}"), axis=1)
    
    # 1. Train Model
    vectorizer = TfidfVectorizer(max_features=5000, stop_words='english', ngram_range=(1, 2))
    all_text = pd.concat([df['profile_text'], df['job_text']])
    vectorizer.fit(all_text)
    
    X_profile = vectorizer.transform(df['profile_text'])
    X_job = vectorizer.transform(df['job_text'])
    X = hstack([X_profile, X_job])
    y = df['matched']
    
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X, y)
    
    # 2. Extract Top Keywords from Training (Comparaison selon le training)
    # We look at words frequently appearing in matched=1 jobs
    matched_jobs_text = " ".join(df[df['matched'] == 1]['job_text'].tolist())
    words = re.findall(r'\b\w{3,}\b', matched_jobs_text.lower())
    
    # Simple frequency count for top keywords
    from collections import Counter
    top_keywords = [word for word, count in Counter(words).most_common(50) if len(word) > 2]
    
    # Save everything
    joblib.dump(model, MODEL_PATH)
    joblib.dump(vectorizer, VECTORIZER_PATH)
    with open(TOP_KEYWORDS_PATH, 'w') as f:
        json.dump(top_keywords, f)
        
    return "Model and Keywords trained successfully."

def run_prediction(input_data):
    """ Predicts matching by comparing live jobs with learned patterns and top keywords """
    try:
        if not os.path.exists(MODEL_PATH) or not os.path.exists(TOP_KEYWORDS_PATH):
            return {"error": "Model not trained. Run with --train first."}

        model = joblib.load(MODEL_PATH)
        vectorizer = joblib.load(VECTORIZER_PATH)
        with open(TOP_KEYWORDS_PATH, 'r') as f:
            learned_keywords = json.load(f)
        
        student = input_data.get('student_profile', {})
        jobs = input_data.get('jobs', [])
        if not jobs: return []

        student_skills = clean_text(student.get('competences_prog', ''))
        student_text = clean_text(f"{student_skills} {student.get('filiere', '')} {student.get('specialite', '')}")
        X_student = vectorizer.transform([student_text])
        
        results = []
        for job in jobs:
            job_title = clean_text(job.get('titreS', ''))
            job_desc = clean_text(job.get('descriptionS', ''))
            job_text = f"{job_title} {job_desc}"
            
            # --- PHASE 1: ML Pattern Matching ---
            X_job_curr = vectorizer.transform([clean_text(job_text)])
            X_combined = hstack([X_student, X_job_curr])
            ml_score = model.predict_proba(X_combined)[0][1] * 100
            
            # --- PHASE 2: Learned Keyword Comparison (Realism) ---
            # How many "Positive Keywords" from the training are present here?
            found_keywords = [kw for kw in learned_keywords if kw in job_text]
            keyword_bonus = min(len(found_keywords) * 2, 20) # Up to 20% bonus
            
            # --- PHASE 3: Student Skill Match ---
            indiv_skills = [s.strip().lower() for s in student_skills.split(',') if s.strip()]
            matched_skills = [s for s in indiv_skills if s in job_text]
            skill_bonus = len(matched_skills) * 8 # High weight on skills
            
            # --- AGGREGATION ---
            # We use ML as base + Keyword realism + Skill accuracy
            final_percentage = (ml_score * 0.4) + (keyword_bonus * 1.5) + (skill_bonus)
            
            # PFE Check
            # --- PHASE 4: Anti-Noise Check ---
            noise_keywords = ["alerte", "connexion", "s'abonner", "créer", "télécharger", "voir plus", "javascript must"]
            if any(nk in job_title for nk in noise_keywords):
                final_percentage = 5 # Minimum score for noise
            
            final_percentage = min(max(final_percentage, 5), 98)


            results.append({
                "titre": job.get('titreS'),
                "entreprise": job.get('entreprise', {}).get('nomE', 'Partner Company'),
                "ville": job.get('lieuS', 'Tunisie'),
                "lien": job.get('compRequisS', '#'),
                "source": job.get('source', 'Web'),
                "pourcentage": round(final_percentage, 1),
                "points_forts": matched_skills[:3],
                "competences_manquantes": [kw for kw in learned_keywords if kw in job_text and kw not in student_skills][:3],
                "conseil": "Profile validated by learned patterns." if final_percentage > 80 else "Partial match based on training data."
            })
            
        results.sort(key=lambda x: x['pourcentage'], reverse=True)
        return results[:5]
        
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--train":
        print(train_model())
        sys.exit(0)
    try:
        raw_input = sys.stdin.read()
        if not raw_input: sys.exit(1)
        print(json.dumps(run_prediction(json.loads(raw_input)), indent=4))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
