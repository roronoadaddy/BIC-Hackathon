"""Interactive demo. Load only your own trusted training artifacts."""
from pathlib import Path

import joblib

ROOT = Path(__file__).resolve().parent
FALLBACK = "General physician"


def load_router(directory=ROOT):
    threshold = float((directory / "threshold.txt").read_text(encoding="ascii"))
    if not 0 < threshold <= 1:
        raise ValueError("Invalid threshold.txt. Check the training artifacts.")
    model = joblib.load(directory / "model.joblib")
    if FALLBACK not in model.classes_:
        raise ValueError("Unexpected model labels. Check model.joblib.")
    return model, threshold


def predict(text, model, threshold):
    text = text.strip()
    if not text:
        raise ValueError("Enter a symptom description.")
    scores = model.predict_proba([text])[0]
    index = int(scores.argmax())
    confidence = float(scores[index])
    uncertain = confidence < threshold
    return {
        "specialist": FALLBACK if uncertain else str(model.classes_[index]),
        "top_model_score": confidence,
        "fallback": uncertain,
    }


def main():
    model, threshold = load_router()
    print("Hackathon demo only. Cannot assess urgency or diagnose.")
    print(f"Scores below {threshold:.0%} trigger the General physician fallback.")
    while True:
        try:
            text = input("\nSymptoms (Enter to quit): ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if not text:
            break
        result = predict(text, model, threshold)
        print("Suggested route:", result["specialist"])
        score = result["top_model_score"]
        if result["fallback"]:
            print(f"Uncertain. Highest model score {score:.2%} was below {threshold:.0%}.")
        else:
            print(f"Model score for this route: {score:.2%}")


if __name__ == "__main__":
    main()
