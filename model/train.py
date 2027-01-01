"""Train a specialist router. Run with python train.py."""
import hashlib
import platform
import re
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score, log_loss
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import make_pipeline, FeatureUnion
from sklearn.svm import LinearSVC
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parent
SEED = 42
FALLBACK = "General physician"
GROUPS = {
    "Dermatologist": ["psoriasis", "impetigo", "fungal infection",
                      "chicken pox", "drug reaction", "allergy"],
    "General physician": ["common cold", "dengue", "malaria",
                          "typhoid", "diabetes"],
    "Pulmonologist": ["bronchial asthma", "pneumonia"],
    "Gastroenterologist": ["gastroesophageal reflux disease",
                           "peptic ulcer disease", "jaundice"],
    "Orthopedist": ["arthritis", "cervical spondylosis"],
    "Cardiologist": ["hypertension", "varicose veins"],
    "Neurologist": ["migraine"],
    "Urologist": ["urinary tract infection"],
}
SPECIALIST = {d: s for s, ds in GROUPS.items() for d in ds}
BASE = "hf://datasets/gretelai/symptom_to_diagnosis/"

def load(name):
    df = pd.read_json(BASE + name, lines=True)
    df["label"] = df["output_text"].str.strip().str.lower().map(SPECIALIST)
    missing = df.loc[df["label"].isna(), "output_text"].unique()
    if len(missing):
        raise SystemExit(f"Add these to GROUPS: {list(missing)}")
    return df


LABELS = sorted(GROUPS)
NAMES = ["word", "character", "combined"]
THRESHOLDS = [0.45, 0.55, 0.65, 0.75]


def key(s):
    return " ".join(re.findall(r"[a-z0-9]+", s.lower()))


def prepare(df):
    df = df[["input_text", "label"]].copy().reset_index(drop=True)
    if df.isna().any().any() or not df.label.isin(LABELS).all():
        raise ValueError("Missing text or invalid label")
    df["key"] = df.input_text.map(key)
    if df.key.eq("").any():
        raise ValueError("Empty symptom description")
    return df


def pipeline(name):
    word = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
    char = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
    features = {"word": word, "character": char,
                "combined": FeatureUnion([("word", word), ("char", char)])}
    return make_pipeline(features[name], LinearSVC(
        class_weight="balanced", C=1.0, random_state=SEED, max_iter=5000))


def folds(df, n):
    cv = StratifiedGroupKFold(n_splits=n, shuffle=True, random_state=SEED)
    return cv.split(df.input_text, df.label, groups=df.key)


def fit(name, real, extra):
    # Each inner model learns from synthetic rows. Its sigmoid calibrator
    # sees only held-out original training rows. Average the 3 probabilities.
    data = pd.concat([real, extra], ignore_index=True)
    synthetic = np.arange(len(real), len(data))
    splits = [(np.concatenate([a, synthetic]), b) for a, b in folds(real, 3)]
    model = CalibratedClassifierCV(pipeline(name), method="sigmoid",
                                    cv=splits, ensemble=True, n_jobs=1)
    model.fit(data.input_text, data.label)
    assert list(model.classes_) == LABELS
    return model


def shorten(text, i):
    # Reproducible stress test, not independent casual patient data.
    words = text.split()[:6]
    for j in reversed(range(len(words))):
        w = words[j]
        if i % 2 and len(w) >= 5:
            words[j] = w[:1] + w[2] + w[1] + w[3:]
            break
    return " ".join(words)


def route(p, threshold):
    pred = np.array(LABELS, dtype=object)[p.argmax(axis=1)]
    low = p.max(axis=1) < threshold
    pred[low] = FALLBACK
    return pred, low


def score(y, p, threshold):
    return f1_score(y, route(p, threshold)[0], labels=LABELS,
                    average="macro", zero_division=0)


def evaluate(title, y, p, threshold):
    pred, low = route(p, threshold)
    raw = route(p, 0)[0]
    matrix = pd.DataFrame(confusion_matrix(y, pred, labels=LABELS),
                          index=LABELS, columns=LABELS)
    return "\n".join([
        title, f"n={len(y)} | raw accuracy={accuracy_score(y, raw):.4f} | "
        f"routed accuracy={accuracy_score(y, pred):.4f} | macro F1={score(y,p,threshold):.4f}",
        f"Low confidence={low.sum()} | changed to GP={(raw != pred).sum()} | "
        f"raw log loss={log_loss(y, p, labels=LABELS):.4f}",
        classification_report(y, pred, labels=LABELS, digits=4, zero_division=0),
        "Routed confusion matrix (rows actual, columns predicted)", matrix.to_string()])


def digest(df):
    return hashlib.sha256(df[["input_text","label"]].to_csv(
        index=False, lineterminator="\n").encode()).hexdigest()


def main():
    real = prepare(load("train.jsonl"))
    extra = prepare(pd.read_csv(ROOT / "extra.csv"))
    count = len(extra)
    extra = extra[~extra.key.isin(real.key)].drop_duplicates("key")
    short = [shorten(t, i) for i, t in enumerate(real.input_text)]
    # Exclude synthetic matches to derived validation prompts too.
    extra = extra[~extra.key.isin(set(map(key, short)))]
    notes = [
        "Specialist routing experiment | proxy labels, no clinical validation",
        f"Python {platform.python_version()}, sklearn {sklearn.__version__}, "
        f"pandas {pd.__version__}, numpy {np.__version__}, joblib {joblib.__version__}",
        BASE, f"Train={len(real)} | synthetic used={len(extra)}/{count}",
        f"Train SHA256 {digest(real)} | synthetic SHA256 {digest(extra)}",
        f"Mapping {GROUPS}",
        "5 outer stratified folds grouped by normalized text, seed 42. "
        "Each fit averages three inner grouped folds with sigmoid calibration. "
        "Synthetic rows only enter classifier/vectorizer fitting.",
        "Balanced LinearSVC C=1 with word TF-IDF (1-2), char_wb (3-5), or both.",
        "Stress proxy uses first six words and swaps letters 2/3 in the last "
        "eligible word on odd rows. It can omit relevant symptoms.",
        "Selection maximizes mean pooled macro F1 across original and stress "
        "out-of-fold predictions. Ties prefer lower original log loss then higher cutoff.",
        "CV selection scores (not independent estimates)",
        "model cutoff original_F1 stress_F1 mean_F1 original_log_loss"]
    best = None
    for name in NAMES:
        p = np.zeros((len(real), len(LABELS)))
        q = np.zeros_like(p)
        for k, (a, b) in enumerate(folds(real, 5), 1):
            print(f"{name} fold {k}/5", flush=True)
            model = fit(name, real.iloc[a], extra)
            p[b] = model.predict_proba(real.input_text.iloc[b])
            q[b] = model.predict_proba([short[i] for i in b])
        loss = log_loss(real.label, p, labels=LABELS)
        for cutoff in THRESHOLDS:
            f = score(real.label, p, cutoff)
            g = score(real.label, q, cutoff)
            avg = (f + g) / 2
            notes.append(f"{name} {cutoff:.2f} {f:.4f} {g:.4f} {avg:.4f} {loss:.4f}")
            rank = (avg, -loss, cutoff)
            if best is None or rank > best:
                best = rank
                winner = name
                threshold = cutoff
    choice = f"Selected {winner}, fallback to {FALLBACK} below {threshold:.0%}"
    print(choice, flush=True)
    notes.append(choice)
    final = fit(winner, real, extra)

    # All choices are frozen before opening the official test split.
    test = prepare(load("test.jsonl"))
    overlap = test.key.isin(set(real.key) | set(extra.key)).to_numpy()
    probs = final.predict_proba(test.input_text)
    notes.append(f"Test SHA256 {digest(test)} | normalized train matches={overlap.sum()}")
    notes.append(evaluate("Official test", test.label, probs, threshold))
    if overlap.any() and not overlap.all():
        notes.append(evaluate("Test excluding exact normalized matches",
                              test.label[~overlap], probs[~overlap], threshold))
    report = "\n\n".join(notes)
    for filename in ("results.txt", "model.joblib"):
        path = ROOT / filename
        backup = ROOT / ("baseline_" + filename)
        if path.exists() and not backup.exists():
            backup.write_bytes(path.read_bytes())
    joblib.dump(final, ROOT / "model.joblib")
    (ROOT / "threshold.txt").write_text(str(threshold), encoding="ascii")
    (ROOT / "results.txt").write_text(report + "\n", encoding="utf-8")
    print(report)
    print("Saved model.joblib, threshold.txt and results.txt")


if __name__ == "__main__":
    with threadpool_limits(limits=1):
        main()
