# MediBridge

MediBridge is a hackathon project that brings doctor search, appointment requests, recovery check-ins, document explanations and ambulance coordination into one web app. A specialist-routing model trained by the team suggests a type of doctor from a short symptom description.

## Contents

1. [Features and roles](#features-and-roles)
2. [Stack and project structure](#stack-and-project-structure)
3. [Requirements](#requirements)
4. [Run the model](#run-the-model)
5. [Run the web app](#run-the-web-app)
6. [Set up the database](#set-up-the-database)
7. [Run both parts together](#run-both-parts-together)
8. [Walkthrough, troubleshooting and safety](#walkthrough-troubleshooting-and-safety)

## Features and roles

| Role | What they can do |
| --- | --- |
| Visitor | Browse approved doctors and create a patient account. |
| Patient | Find doctors, request available appointments, share intake details with consent, log recovery, and request AI explanations of lab reports or prescriptions. View and cancel their own transport requests. |
| Doctor | Accept an invitation and set up an account, maintain a professional profile and schedule, respond to appointments, and review shared intake and eligible recovery records. |
| Admin | Invite doctors, approve their directory listings, manage user roles and the ambulance fleet, and view charts with PDF and CSV exports. Analytics offer 30-day, 90-day and 12-month views. |
| Emergency staff | Claim transport requests and record when the vehicle is en route, arrives or completes the trip. Staff coordinate with the crew directly. |

## Stack and project structure

The app uses JavaScript, Next.js App Router, React and Tailwind CSS. Supabase provides authentication, PostgreSQL and public storage for professional doctor photos. Row-level security limits access to database rows. Gemini powers document explanations and recovery review. Flask serves the team’s scikit-learn model. Leaflet renders ambulance base locations. Recharts and jsPDF support admin analytics.

```mermaid
flowchart LR
    U["Browser and role workspaces"] <--> A["MediBridge · Next.js"]
    U -->|"Signed-in reads and writes"| S["Supabase · Auth, PostgreSQL, Storage"]
    A <-->|"Verified requests and database operations"| S
    A <-->|"Recovery review and document explanations"| G["Gemini"]
    A <-->|"English symptom text and specialty result"| F["Flask · POST /predict"]
    F --> M["Saved classifier and cutoff"]
```

```text
BIC-Hackathon/
├── README.md
├── model/                    Python training, prediction and Flask API
│   ├── train.py              Train and evaluate the classifier
│   ├── predict.py            Load artifacts and try predictions in a terminal
│   ├── api.py                Run the local API
│   ├── extra.csv             Synthetic training examples
│   └── results.txt           Recorded method, metrics and confusion matrix
└── medibridge/
    ├── app/                  Pages and API routes
    ├── components/           Shared UI, charts and providers
    ├── features/             Workspace features
    ├── lib/                  AI, booking and Supabase helpers
    ├── supabase/             Migrations, diagnostics and test fixtures
    └── docs/                 Audit and verification notes
```

## Requirements

| Item | Version or source |
| --- | --- |
| Python and pip | Python 3.14. The recorded training run used 3.14.10. |
| Model dependencies | scikit-learn **1.9.1** is pinned. Flask, fsspec, huggingface_hub, joblib, NumPy, pandas and threadpoolctl are listed without pins. The training report records pandas 3.1.2, NumPy 2.6.0 and joblib 1.6.0. |
| Node.js and npm | Use Node.js 22.13+ within the 22 line or Node.js 24+. These meet the locked package requirements, including ESLint. Use npm to install from the lockfile. |
| Web packages | Next.js 16.5.3, React 19.3.1, Tailwind CSS 4.3.3 and ESLint 10.17.0. |
| Client libraries | Supabase JS 2.121.0, Supabase SSR 0.12.7 and Google GenAI 3.12.0. See the [lockfile](medibridge/package-lock.json) for the full list. |
| Services | A team Supabase project with Auth, database and Storage, plus access to Gemini for explanations and recovery review. Training needs access to the Hugging Face dataset `gretelai/symptom_to_diagnosis`. |

Get the private configuration file from the team lead before running the web app. Keep it outside version control.

## Run the model

Run the following from the repository root in PowerShell. The virtual environment keeps the model libraries separate from other projects.

```powershell
Set-Location model
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe api.py
```

On macOS or Linux, use these commands from the repository root.

```bash
cd model
python3.14 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
./.venv/bin/python api.py
```

The server loads the checked-in `model.joblib` and `threshold.txt` when it starts and listens on local loopback port 5000. Load only trusted artifacts from this project or your own training run. In a second PowerShell terminal, check the API with a fictional example.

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

The response includes `suggested_specialist`, `model_score`, `uncertain` and `message`. The score is the classifier’s highest score before fallback. Below the saved cutoff, the response recommends **General physician** and marks the prediction uncertain.

To retrain, stop Flask and run `.\.venv\Scripts\python.exe train.py` from `model/` in PowerShell or `./.venv/bin/python train.py` on macOS or Linux. Training compares word, character and combined TF-IDF features with a calibrated linear support vector classifier. Grouped cross-validation uses the training split, with synthetic examples used only in fitting. The script selects the model and cutoff before evaluating the official test split. It rewrites `model.joblib`, `threshold.txt` and `results.txt`. Restart Flask to load the new artifacts. Use the same interpreter with `predict.py` for interactive predictions.

The checked-in report records **94.81% routed accuracy on 212 test examples**, and **94.79% on 211** after excluding one normalized match with training data. These are dataset results for proxy specialty labels. See the [training report](model/results.txt) for the method and confusion matrices.

## Run the web app

From the repository root, run in PowerShell:

```powershell
Set-Location medibridge
npm ci
npm run dev
```

On macOS or Linux use `cd medibridge` instead of `Set-Location medibridge`. The npm commands stay the same. Use the local address shown by Next.js, normally port 3000. Sign-in and data features require the team configuration and database setup below.

To check and serve a production build, stop the dev server and run from `medibridge/`.

```powershell
npm run lint
npm run build
npm run start
```

## Set up the database

Use a Supabase project prepared for the team. For an existing database, start with the read-only checks below and compare their results with recorded migration history. `sql_editor_status.sql` checks markers through private account settings. Verify the four ambulance migrations separately. If marker results are partial, reconcile the existing objects before applying the missing migrations. For a fresh database, apply the numbered files once in the order below from [supabase/migrations](medibridge/supabase/migrations/).

| Order | SQL file | What it does | Safe to run twice? |
| ---: | --- | --- | --- |
| 1 | `20270101000000_create_profiles.sql` | Creates profiles, owner access rules and the signup trigger. | No. |
| 2 | `20270102000000_workspace_schema.sql` | Adds roles and cities, backfills profiles, creates doctor, schedule, appointment and check-in tables, and prevents slot conflicts. | No. Existing tables or policies can collide. |
| 3 | `20270103000000_emergency_requests.sql` | Adds the emergency role and the original request queue. The current transport UI uses ambulance bookings. | No. |
| 4 | `20270103001000_doctor_approval.sql` | Adds doctor approval, visibility rules and an approval function. | No. |
| 5 | `20270104000000_admin_patient_privacy_public_doctors.sql` | Adds public approved-doctor lookup, admin history and role controls, and patient and confirmed-care access rules. | Apply once. It rewrites policies and functions and updates doctor rows. |
| 6 | `20270105000000_admin_doctor_invites_and_avatars.sql` | Adds invitation helpers, qualifications, biography and professional photo storage. The onboarding helper replaces a doctor’s schedule rows when called. | Apply once. Replaying can replace the directory function or bucket settings. |
| 7 | `20270106000000_require_complete_doctor_approval.sql` | Checks required professional details before a doctor can be published. | Repeatable at this schema step. It replaces the approval function. |
| 8 | `20270107000000_grant_doctor_onboarding_read_columns.sql` | Adds narrow server permissions for existing account and avatar checks. | Repeatable at this schema step. |
| 9 | `20270108000000_doctor_self_service_avatar.sql` | Restricts server doctor-directory writes to updating the public photo path. | Repeatable at this schema step. It re-applies grants. |
| 10 | `20270108001000_recovery_booking.sql` | Makes temperature optional, adds AI review, adds a department field and creates appointment intake and booking functions. | No. Reconcile older installs that used `20270108000000_recovery_booking.sql`. |
| 11 | `20270109000000_private_account_settings.sql` | Creates owner-only preferences, details and private photo storage. | No. |
| 12 | `20270110000000_ambulances.sql` | Creates the signed-in ambulance directory. | No. |
| 13 | `20270110001000_ambulance_bookings.sql` | Adds fleet detail columns, pickup bookings and a unique index for one active booking per ambulance. | No. |
| 14 | `20270110002000_admin_ambulance_writes.sql` | Adds admin-only fleet changes. Calling the delete function removes a vehicle with no booking history. Vehicles with history must be marked unavailable. | No. |
| 15 | `20270110003000_ambulance_workflow.sql` | Adds staff assignment, guarded status changes and patient cancellation. Existing open bookings start at Requested. Review those bookings before staff claim them. | No. |

The following files are outside the numbered migration chain. Paths are relative to [medibridge/supabase](medibridge/supabase/).

| SQL file | When and why to use it | Safe to run twice? |
| --- | --- | --- |
| `ai_logs/recovery_review.sql` | Optional standalone recovery schema change after the workspace and privacy migrations. It allows empty temperature and adds `ai_review`. Skip it on the full setup because step 10 includes both changes. | Yes, once the workspace schema exists. Existing check-ins keep their values. |
| `sql_editor_status.sql` | Before and after setup. Shows present, missing or partial markers through private account settings. | Yes, read-only. |
| `diagnose_workspace_schema.sql` | Before retrying a failed workspace setup. Inspects expected tables, columns and access rules. | Yes, read-only. |
| `check_remaining_migrations.sql` | On an existing workspace, inspect later emergency, privacy and doctor onboarding markers before deciding what to apply. | Yes, read-only. |
| `check_doctor_onboarding.sql` | After onboarding and avatar migrations. Use a staging doctor to check invite, profile, listing, schedule and photo readiness. | Yes, read-only. |
| `seed.sql` | Optional, after setup in a test database. Adds fictional check-ins for a selected test account if it has none. It leaves the fleet empty. | Yes, when run sequentially. It writes test rows on the first eligible run. |
| `checks.sql` | Test database only, after creating a test patient, two approved doctors, a confirmed visit, a pending visit and seeded check-ins. Exercises access and role rules. | Yes, with the required fixtures and the whole transaction through `ROLLBACK`. |
| `check_account_settings.sql` | Isolated test database only, after step 11. Inserts two fixture users and tests private settings access. | Yes, if the fixed fixture IDs are unused and the whole transaction rolls back. |

**Data changes.** The numbered setup files do not clear tables. Some replace policies, functions or grants. The app can delete a patient’s own check-ins. Foreign keys can cascade when an account or parent record is deleted. The two transactional test scripts temporarily change rows and roles, so run the complete scripts only in a test database. Keep test fixtures out of a live project.

### Create the first admin

1. After applying the migrations, register the intended team admin through the web app and confirm the account if email confirmation is enabled. Public signups start as patients.
2. A team member with database access should verify the account in Supabase Auth, then use the single-account bootstrap SQL in the [Supabase setup guide](medibridge/supabase/README.md#test-accounts-and-fixtures). Confirm it returns exactly one profile with the admin role.
3. Open the admin workspace and use **Admin → Users** to manage admin and emergency roles. Use **Admin → Doctors** to invite doctors with professional details. Existing patient accounts cannot be converted to doctors through onboarding.
4. Have the project owner configure Auth redirects, invitation, confirmation and recovery templates, email delivery and Google sign-in as needed. Use the callback paths and template instructions in the [Supabase Auth guide](medibridge/supabase/README.md#authentication). Send fresh invitation links after changing the templates.

## Run both parts together

1. Start Flask from `model/` and confirm the local `POST /predict` request works.
2. Keep Flask running and start Next.js from `medibridge/` in a second terminal. By default the Next.js server calls Flask on loopback port 5000. For separate hosts, have the team lead supply the private server configuration for an authenticated HTTPS connection.
3. Sign in as a patient and open **Recovery**. Use fictional symptom text without identifying details. Answer any follow-up questions and open the review. For a usable physical complaint, look for **Who to see** and a successful `POST /predict` in the Flask terminal.
4. If a specialty is returned, look for approved doctors with open slots. When the specialty has no openings, the booking panel can show available general physicians. A review can still appear if the classifier is unavailable. In that case there is no model recommendation.

Gemini prepares the English symptom text for the model and writes the review, which can use up to five earlier check-ins. Only the trained classifier supplies the specialty label. Recovery and the document tools support English, Nepali and Romanized Nepali. The standalone classifier expects English.

## Walkthrough, troubleshooting and safety

### Walkthrough for judges

- **Patient and doctor.** Use staging accounts to browse an approved doctor, request an open slot, review exactly what is shared, and confirm the request from the doctor workspace. Show the original intake alongside any summary labeled **AI-generated, please verify**.
- **Recovery and documents.** Save a fictional check-in, answer any follow-up questions and show the specialty and slot list if available. Explain a fictional PDF, JPG or PNG with consent. Uploads are limited to 10 MB total and explanations stay in the page session.
- **Admin.** Show the approved doctor directory, the invitation workflow and the analytics filters. Download a PDF or CSV.
- **Transport.** With a staging vehicle and test contacts, create a request, claim it as emergency staff and update the trip status. Show the patient’s request history and cancellation. The interface records progress and staff coordinate directly with the crew.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| Flask cannot load the model | Run with the project’s installed scikit-learn version and keep the trusted model and threshold together. |
| The Flask address displays JSON | The root path reports status. Send JSON to `POST /predict` from a terminal for a prediction. The default local API is intended for server-to-server calls. |
| Recovery has a review without a recommendation | Check the Flask terminal, the team configuration and whether Gemini produced usable physical symptoms. Vague or mental-health complaints can end without a suggested specialty. |
| An invite or reset link fails | Check the Auth templates and allowed redirects, then request a fresh link. Allow popups for Google sign-in and keep the initiating tab open. |
| A doctor or time is missing | Check approval, accepting status, working days, existing reservations and urgency restrictions. Refresh after a slot conflict. |
| The database reports an existing relation or missing column | Inspect the migration markers and actual schema. Resolve partial installations before replaying any SQL. |
| Upload or explanation fails | Check the file type, 10 MB total limit, sign-in, consent, connection and team AI configuration. |
| The transport list is empty | An admin must register available vehicles. Check the fleet and booking migrations and refresh the list. |

### Limits and verification

- The model covers eight routing categories. It has no clinical validation and does not assess urgency. Its scores do not estimate disease risk.
- Recovery checks for emergency warning signs before calling AI. AI explanations can be wrong. Review them with a qualified clinician or pharmacist. Remove names and identifying details before sending text or documents to the AI service.
- **Call 102 in an emergency.** Do not wait for an appointment, recovery review or transport request. The app does not automatically dispatch a vehicle or provide live GPS tracking.
- This README was checked against the source, package lockfile and SQL scripts. App lint passed. Local checks used Python 3.14.7, scikit-learn 1.9.1, Flask 3.1.3, Node.js 26.8.2 and npm 12.2.0. Flask’s test client returned 200 for the health and sample prediction routes and 400 for empty symptoms.
- Fresh installs, retraining, a new production build, macOS/Linux execution, hosted SQL, real email delivery and a live Gemini-to-Flask session were not verified for this documentation update. See the [prior portal verification report](medibridge/docs/portal-verification.md) for the scope and limits of the app tests.
