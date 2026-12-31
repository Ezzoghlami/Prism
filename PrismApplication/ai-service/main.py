import os
import random
import re

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException

app = FastAPI(title="PRISM Student Analytics API", version="1.0.0")

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")
try:
    model = joblib.load(MODEL_PATH)
    print(f"AI model loaded from {MODEL_PATH}")
except Exception as exc:
    print(f"AI model unavailable: {exc}")
    model = None


def extract_grades(text):
    parts = text.split(", ")
    grades = []
    status = "Unknown"
    for part in parts:
        if "Current Status:" in part:
            status = part.replace("Current Status: ", "").strip()
        elif ":" in part:
            match = re.match(r"(.*): ([\d\.]+)", part)
            if match:
                grades.append({"subject": match.group(1).strip(), "score": float(match.group(2))})
    return grades, status


def predict_probability(avg, absences, tentatives, status):
    if model is not None:
        features = pd.DataFrame(
            [[avg, absences, tentatives]],
            columns=["avg", "absences", "tentatives"],
        )
        return round(float(model.predict_proba(features)[0][1]) * 100, 1)
    return min(99, round((avg / 20 * 100) + (5 if status == "GOLD" else 0), 1))


@app.get("/")
def read_root():
    return {"status": "online", "message": "PRISM student analytics service"}


@app.post("/analyze-grades")
def analyze(data: dict):
    grades, status = extract_grades(data.get("grades", ""))
    if not grades:
        return {"analysis": "Insufficient data."}

    scores = [grade["score"] for grade in grades]
    avg = sum(scores) / len(scores)
    best = max(grades, key=lambda grade: grade["score"])
    worst = min(grades, key=lambda grade: grade["score"])
    trend = "STABLE"
    if scores[-1] > avg + 1:
        trend = "ASCENDING"
    elif scores[-1] < avg - 1:
        trend = "DESCENDING"

    absences = int(data.get("absences", 0))
    tentatives = int(data.get("tentatives", 1))
    probability = predict_probability(avg, absences, tentatives, status)

    quotes = [
        "Success is the sum of small efforts repeated day after day.",
        "Your potential is infinite; focus on the next step.",
        "Excellence is not an act, but a habit.",
        "Perseverance transforms failure into success.",
    ]

    report = "INTELLIGENT PEDAGOGICAL REPORT\n"
    report += f"STATUS: {status}\nTREND: {trend}\nPREDICTED PROBABILITY: {probability}%\n\n"
    report += f"MAJOR STRENGTH: {best['subject']} ({best['score']}/20).\n"
    report += f"GROWTH AREA: {worst['subject']} ({worst['score']}/20).\n\n"
    if trend == "ASCENDING":
        report += "Your progress is improving. Keep this momentum."
    elif probability > 80:
        report += "Your foundations look solid. Focus on consistency."
    elif probability > 50:
        report += f"Pay particular attention to {worst['subject']}."
    else:
        report += f"Prioritize {worst['subject']} and seek support."
    if absences > 2:
        report += f" Recorded absences: {absences}."
    report += f"\n\nDAILY THOUGHT: {random.choice(quotes)}"
    return {"analysis": report}


@app.post("/predict")
def predict_only(data: dict):
    grades, status = extract_grades(data.get("grades", ""))
    if not grades:
        raise HTTPException(status_code=422, detail="At least one grade is required.")
    avg = sum(grade["score"] for grade in grades) / len(grades)
    probability = predict_probability(
        avg,
        int(data.get("absences", 0)),
        int(data.get("tentatives", 1)),
        status,
    )
    return {"probability": probability}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host=os.getenv("AI_SERVICE_HOST", "0.0.0.0"),
        port=int(os.getenv("AI_SERVICE_PORT", "8055")),
    )
