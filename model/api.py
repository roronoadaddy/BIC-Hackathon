"""Server-to-server API for the specialist-routing model."""
import os
from hmac import compare_digest

from flask import Flask, jsonify, request

from predict import load_router, predict as classify

MODEL, THRESHOLD = load_router()
API_KEY = os.environ.get("SPECIALIST_MODEL_KEY", "").strip()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16384


@app.get("/")
def home():
    return jsonify({
        "service": "symptom specialist router",
        "status": "running",
        "endpoint": "POST /predict",
    })


@app.post("/predict")
def predict():
    # Local demos use loopback. A separate deployment needs a shared secret.
    if API_KEY:
        provided = request.headers.get("Authorization", "")
        if not compare_digest(provided.encode(), f"Bearer {API_KEY}".encode()):
            return jsonify({"error": "Unauthorized"}), 401
    elif request.remote_addr not in ("127.0.0.1", "::1") or request.headers.get("Origin"):
        return jsonify({"error": "Local server requests only."}), 403

    data = request.get_json(silent=True)
    symptoms = data.get("symptoms") if isinstance(data, dict) else None
    if not isinstance(symptoms, str) or not symptoms.strip() or len(symptoms) > 1000:
        return jsonify({"error": "Please describe the symptoms."}), 400

    result = classify(symptoms, MODEL, THRESHOLD)
    response = jsonify({
        "suggested_specialist": result["specialist"],
        "model_score": round(result["top_model_score"], 4),
        "uncertain": result["fallback"],
        "message": (
            "Uncertain description. General physician is recommended."
            if result["fallback"] else "Routing suggestion only. This is not a diagnosis."
        ),
    })
    response.headers["Cache-Control"] = "no-store"
    return response


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
