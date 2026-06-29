import pandas as pd
from fastapi import FastAPI
import re
import random
import joblib
import os

app = FastAPI()

# Load the model
model_path = os.path.join(os.path.dirname(__file__), "model.pkl")
try:
    model = joblib.load(model_path)
    print(f"AI Model loaded successfully from {model_path}")
except Exception as e:
    print(f"Error loading model: {e}")
    model = None

@app.get("/")
def read_root():
    return {"status": "online", "message": "AI Analysis Service is running on port 8055"}

def extract_grades(text):
    parts = text.split(", ")
    grades = []
    status = "Unknown"
    for p in parts:
        if "Current Status:" in p:
            status = p.replace("Current Status: ", "").strip()
        elif ":" in p:
            match = re.match(r"(.*): ([\d\.]+)", p)
            if match:
                grades.append({"subject": match.group(1).strip(), "score": float(match.group(2))})
    return grades, status

@app.post("/analyze-grades")
def analyze(data: dict):
    grades, status = extract_grades(data.get("grades", ""))
    if not grades: return {"analysis": "Insufficient data."}

    scores = [g['score'] for g in grades]
    avg = sum(scores) / len(scores)
    best = max(grades, key=lambda x: x['score'])
    worst = min(grades, key=lambda x: x['score'])

    # 📈 TREND CALCULATION
    last_score = grades[-1]['score']
    trend = "STABLE"
    if last_score > avg + 1: trend = "ASCENDING 🚀"
    elif last_score < avg - 1: trend = "DESCENDING ⚠️"

    # 🔮 PRÉDICTION (IA)
    absences = data.get("absences", 0)
    tentatives = data.get("tentatives", 1)
    
    if model:
        # Use DataFrame to avoid feature name warnings
        input_data = pd.DataFrame([[avg, absences, tentatives]], columns=["avg", "absences", "tentatives"])
        prediction_proba = model.predict_proba(input_data)[0][1] * 100
        prediction = round(prediction_proba, 1)
        print(f"DEBUG: AI Prediction for avg={avg}, abs={absences}, tent={tentatives} => {prediction}%")
    else:
        prediction = min(99, round((avg/20*100) + (5 if status=="GOLD" else 0), 1))
        print("DEBUG: Fallback prediction used (Model not loaded)")

    # 🎨 REPORT GENERATION (English)
    quotes = [
        "Success is the sum of small efforts repeated day after day.",
        "Your potential is infinite, focus on the next step.",
        "Excellence is not an act, but a habit.",
        "Perseverance transforms failure into success."
    ]

    # Structure expected by frontend (indices 2, 3, 4):
    report = "✨ INTELLIGENT PEDAGOGICAL REPORT ✨\n"
    report += "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n"
    report += f"📊 STATUS : {status}\n"
    report += f"📈 TREND : {trend}\n"
    report += f"🎯 PROBABILITY : {prediction}%\n\n"

    report += f"🌟 MAJOR STRENGTH :\n"
    report += f"Congratulations! You excel particularly in '{best['subject']}' with a score of {best['score']}/20. Keep building on this strength.\n\n"

    report += f"🛠️ GROWTH AREA :\n"
    report += f"The subject '{worst['subject']}' ({worst['score']}/20) requires strategic attention. Targeted revision could significantly stabilize your average.\n\n"

    report += f"💡 EXPERT STRATEGY :\n"
    if trend == "ASCENDING 🚀":
        report += "Your progress is excellent! Keep this momentum to reach Silver or Gold status."
    elif prediction > 80:
        report += "Your foundations are solid. Focus on consistency to guarantee your final success."
    elif prediction > 50:
        report += f"You are on the right track, but '{worst['subject']}' is holding back your average. A small extra effort will be enough."
    else:
        report += f"Warning: Your current average is critical. Absolute priority on '{worst['subject']}' and ask for help if needed to get back on track."
    
    if absences > 2:
        report += f" (Note: Your {absences} absences are weighing heavily on your score)."

    report += f"\n\n✨ DAILY THOUGHT :\n"
    report += f"{random.choice(quotes)}"

    return {"analysis": report}

@app.post("/predict")
def predict_only(data: dict):
    grades, status = extract_grades(data.get("grades", ""))
    if not grades: return {"probability": 0}
    
    scores = [g['score'] for g in grades]
    avg = sum(scores) / len(scores)
    
    absences = data.get("absences", 0)
    tentatives = data.get("tentatives", 1)

    if model:
        input_data = pd.DataFrame([[avg, absences, tentatives]], columns=["avg", "absences", "tentatives"])
        prediction_proba = model.predict_proba(input_data)[0][1] * 100
        prediction = round(prediction_proba, 1)
        print(f"DEBUG: AI Prediction (Rapid) => {prediction}%")
    else:
        prediction = min(99, round((avg/20*100) + (5 if status=="GOLD" else 0), 1))
    
    return {"probability": prediction}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8055)
