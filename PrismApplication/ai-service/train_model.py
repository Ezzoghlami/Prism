import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
import joblib
import os

# 1. Charger les données
csv_path = os.path.join(os.path.dirname(__file__), "students.csv")
data = pd.read_csv(csv_path)

# 2. Features (X) et target (y)
X = data[["avg", "absences", "tentatives"]]
y = data["success"]

# 3. Split (optionnel mais propre)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 4. Créer le modèle
model = LogisticRegression()

# 5. Entraîner
model.fit(X_train, y_train)

# 6. Sauvegarder
model_path = os.path.join(os.path.dirname(__file__), "model.pkl")
joblib.dump(model, model_path)

print(f"Modele entraine et sauvegarde sous {model_path} !")
