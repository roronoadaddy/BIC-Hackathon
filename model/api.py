"""Small local API for the specialist-routing model."""
from pathlib import Path

import joblib
from flask import Flask, jsonify, request
from flask_cors import CORS

ROOT = Path(__file__).resolve().parent
FALLBACK = "General physician"
MODEL = joblib.load(ROOT / "model.joblib")
THRESHOLD = float((ROOT / "threshold.txt").read_text(encoding="ascii"))

app = Flask(__name__)
CORS(app)


@app.get("/")
def home():
    return jsonify({
        "service": "symptom specialist router",
        "status": "running",
        "endpoint": "POST /predict",
    })


@app.post("/predict")
def predict():
    data = request.get_json(silent=True) or {}
    symptoms = str(data.get("symptoms", "")).strip()
    if not symptoms:
        return jsonify({"error": "Please describe the symptoms."}), 400

    scores = MODEL.predict_proba([symptoms])[0]
    index = int(scores.argmax())
    model_specialist = str(MODEL.classes_[index])
    score = float(scores[index])
    uncertain = score < THRESHOLD
    return jsonify({
        "suggested_specialist": FALLBACK if uncertain else model_specialist,
        "model_score": round(score, 4),
        "uncertain": uncertain,
        "message": (
            "Uncertain description. General physician is recommended."
            if uncertain else "Routing suggestion only. This is not a diagnosis."
        ),
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
