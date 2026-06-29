import joblib
import os

model_path = os.path.join(os.path.dirname(__file__), "model.pkl")
try:
    model = joblib.load(model_path)
    print(f"Modèle chargé avec succès depuis {model_path}")
    
    # Test cases
    tests = [
        {"avg": 12, "absences": 1, "tentatives": 1},
        {"avg": 12, "absences": 5, "tentatives": 1},
        {"avg": 8, "absences": 1, "tentatives": 1},
        {"avg": 15, "absences": 0, "tentatives": 1}
    ]
    
    for t in tests:
        prob = model.predict_proba([[t["avg"], t["absences"], t["tentatives"]]])[0][1] * 100
        print(f"Moyenne: {t['avg']}, Absences: {t['absences']}, Tentatives: {t['tentatives']} => Probabilité: {prob:.1f}%")

except Exception as e:
    print(f"Erreur : {e}")
