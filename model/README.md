# MediBridge specialist-routing model

This Python service suggests which type of doctor to see from an English symptom description. The team trains the classifier from scratch with scikit-learn. MediBridge calls it from the server during a recovery review.

## Contents

- [Quick start](#quick-start)
- [Try a prediction](#try-a-prediction)
- [Train and evaluate](#train-and-evaluate)
- [Files and integration](#files-and-integration)

## Quick start

Use Python **3.14** and install the dependencies in [requirements.txt](requirements.txt). The saved model uses **scikit-learn 1.9.1**. Get the private configuration file from the team lead if you’re connecting to the team deployment.

From the repository root in PowerShell:

```powershell
Set-Location model
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe api.py
```

From the repository root on macOS or Linux:

```bash
cd model
python3.14 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
./.venv/bin/python api.py
```

Flask loads the saved model and cutoff on startup and listens on loopback port 5000. You can use the checked-in artifacts immediately. Load only trusted Joblib files. Keep the development server local.

## Try a prediction

In another PowerShell terminal, send this fictional example:

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:5000/'
$body = @{ symptoms = 'itchy red patches on my arms' } | ConvertTo-Json
Invoke-RestMethod -Uri 'http://127.0.0.1:5000/predict' -Method Post -ContentType 'application/json' -Body $body
```

On macOS or Linux:

```bash
curl --fail-with-body http://127.0.0.1:5000/
curl --fail-with-body http://127.0.0.1:5000/predict \
  -H 'Content-Type: application/json' \
  -d '{"symptoms":"itchy red patches on my arms"}'
```

The root endpoint reports service status. Prediction takes a non-empty JSON `symptoms` string of up to 1,000 characters and returns `suggested_specialist`, `model_score`, `uncertain` and `message`. The score belongs to the highest-scoring class before fallback. Below the saved cutoff of **0.45**, the model suggests **General physician** and sets `uncertain` to `true`. Use the score only to interpret the classifier’s routing decision.

For interactive use without Flask, run `.\.venv\Scripts\python.exe predict.py` from `model/` in PowerShell or `./.venv/bin/python predict.py` on macOS or Linux. Press Enter on an empty line to exit.

## Train and evaluate

Stop Flask and run the command from `model/`. Training needs internet access to download the official train and test splits of `gretelai/symptom_to_diagnosis` from Hugging Face.

```powershell
.\.venv\Scripts\python.exe train.py
```

On macOS or Linux use `./.venv/bin/python train.py`. Training rewrites `model.joblib`, `threshold.txt` and `results.txt`. The script makes a one-time backup of an existing model and report if their backup files are absent. Restart Flask after retraining to load the new artifacts.

The script maps dataset diagnosis labels to eight specialties. It compares word, character and combined TF-IDF features with a balanced linear support vector classifier. Five outer folds group descriptions by normalized text. Three inner grouped folds calibrate the classifier scores. The synthetic examples enter fitting only. A stress check shortens the original training descriptions and introduces some typos. The script selects the feature set and cutoff on the training folds before reading the official test split.

| Recorded test split | Examples | Routed accuracy | Macro F1 |
| --- | ---: | ---: | ---: |
| Official test | 212 | 94.81% | 0.9664 |
| Excluding one normalized match with training data | 211 | 94.79% | 0.9661 |

The recorded run used 853 original training rows and 160 synthetic rows, and selected character features. The [training report](results.txt) contains the versions, selection scores, confusion matrices and test results. These results measure routing against mapped dataset labels. How the model performs on real patient descriptions remains unverified.

## Files and integration

| File | Purpose |
| --- | --- |
| [api.py](api.py) | Flask status and prediction endpoints |
| [predict.py](predict.py) | Artifact loading, score cutoff and interactive prediction |
| [train.py](train.py) | Data preparation, model selection, training and test evaluation |
| [extra.csv](extra.csv) | Fictional training examples |
| `model.joblib` and `threshold.txt` | Saved classifier and its cutoff |
| [results.txt](results.txt) | Reproducibility and evaluation evidence |

For the web app, start Next.js in a second terminal and follow the [repository setup guide](../README.md#run-both-parts-together). The recovery flow checks emergency warning signs first. Gemini can prepare English text from the complaint, and this classifier supplies the specialty label for supported physical complaints. If Flask is offline, recovery can still show guidance without a model recommendation. The classifier does not diagnose or assess urgency. **Call 102 in an emergency.**
