# MediBridge

MediBridge is a JavaScript-only Next.js App Router starter for patient, doctor,
emergency, and admin workspaces. Application code lives at the repository root;
there is no `src/` directory.

See the [release review](docs/project-review.md), [storage audit](docs/storage-audit.md) and [SQL Editor checks](supabase/sql_editor_status.sql).
Supabase sessions use cookies and persist across reloads and tabs. Update Supabase email templates before deployment.

## Getting started

1. Install dependencies with `npm install`.
2. Ensure `.env.local` has the Supabase URL and publishable key shown in
   `.env.example`, plus the server-only Supabase service-role key for doctor
   invitations, photo uploads, reservations and recovery review writes. `.env.local` is ignored by Git; do not commit
   it or expose the service-role key to browser code.
3. Complete the Supabase Auth URL/provider setup and apply migrations in the
   order described in [supabase/README.md](./supabase/README.md).
4. Start the development server with `npm run dev`.

The app runs at [http://localhost:3000](http://localhost:3000).

## Deployment and indexing

Set `SITE_URL` to the canonical public HTTPS origin before building. On Vercel
the production project domain is the fallback. With neither setting, absolute
links and structured data are omitted and the sitemap has no entries. Verify
`/robots.txt`, `/sitemap.xml` and the preview at `/share.png` after deployment.
The public pages are `/` and `/doctors`. The directory uses the anonymous
approved-doctor RPC on each request. Keep fictional demo accounts off the
production project. Vercel previews request no indexing.

Preserve the original host, port and HTTPS scheme when proxying requests.
Use edge rate limits on public chat and patient AI routes. The process-local
chat concurrency cap cannot enforce a shared provider quota across instances.
Set `GEMINI_API_KEY_1` for chat and `GEMINI_API_KEY_2` for document and recovery
tools. Both keys belong only on the server.

## Recovery check-in demo

Use fictional data. The trained model suggests a type of professional and has
no clinical validation. It does not diagnose conditions or determine urgency.

1. Apply the migrations through `20270111000000_protect_reviews_and_visit_status.sql`. Set `GEMINI_API_KEY_2` in `.env.local`.
2. From the sibling `model` folder, use Python 3.14 and the project's trusted
   `model.joblib` and `threshold.txt`. Install dependencies once with
   `python -m pip install -r requirements.txt`. Start Flask with `python api.py`.
3. In a second terminal, run `npm run dev` from `medibridge`. Sign in as a
   patient, open `/patient/recovery` and try “I have itchy red patches on my
   arms for two days.” Answer any questions and check **Who to see**.
   A successful model call appears as `POST /predict` with status 200 in Flask.

Emergency rules run first. Gemini handles questions and prepares current
symptoms in English for the eight-class classifier. Only the symptom text is
sent to Flask. The Python API is the sole source of doctor suggestions. It
returns General physician when its score is below the trained cutoff. Gemini
can explain the result and review up to five past entries.

If Flask is offline, returns an invalid prediction or receives no usable
symptoms, Recovery shows no doctor recommendation. Mental health is outside
the eight trained classes and also gets no recommendation. A failed Gemini
intake uses local guidance. If only the explanation fails, the app keeps
the Python result. Emergency instructions always take priority.

For evidence, inspect `review.routing` in the recovery response or
`check_ins.ai_review.routing` on the saved check-in. The `status` field
distinguishes `model`, `uncertain`, `unavailable`, `unclear` and `mental_health`.
`topModelScore` is the highest classifier score before fallback. It does
not measure the likelihood of a disease or the accuracy of a fallback.

Next.js calls `http://127.0.0.1:5000/predict` by default. For a separate
deployment, set the full HTTPS endpoint in server-only `SPECIALIST_MODEL_URL`
and the same secret `SPECIALIST_MODEL_KEY` in both server environments.
Keep the local development server private. Do not expose its unkeyed endpoint.

## Scripts

- `npm run dev` — start the development server
- `npm test` — run regression tests with Node.js
- `npm run lint` — lint the project
- `npm run build` — create a production build
- `npm run start` — serve the production build

## Project structure

- `app/` — public, authentication, and role-based routes; API route handlers
- `components/` — shared UI primitives, charts, providers, and the workspace shell
- `features/` — feature-specific modules as they are implemented
- `lib/` — Supabase, Gemini, and general helpers
- `constants/`, `hooks/`, `types/` — shared application code
- `public/` — static images, icons, and the brand logo
- `supabase/` — local Supabase configuration, migrations, and seed data

Route groups such as `(public)` and `(auth)` organize files without changing
their URL paths. Pages and route handlers use `.js`; configuration remains
JavaScript as well.

## Integration status

Email/password and Google login/signup, plus password recovery, use Supabase
Auth. Patient, doctor, admin and emergency-staff workspaces use Supabase tables
under row-level security. Patient emergency requests persist in the shared
emergency-staff queue; this demo does not dispatch ambulances. Admins can manage
user roles and doctor approval, and review patient appointments and recovery
check-ins. Doctors are invited and managed from **Admin → Doctors**; approved
professional profiles and optional photos are public, while patient profiles
and account emails are protected. See `supabase/README.md` for migration order,
test-account setup, patient-only fictional seed data (`seed.sql`) and security
checks (`checks.sql`).

Recovery uses `/api/ai/recovery-summary` for both questions and the final
review. The separate `/api/ai/recommend-doctor` route reads the latest completed recommendation.
Do not use the emergency pages as a substitute for local emergency services.

Every new signup is a patient. Bootstrap the first admin in SQL; admins can
then invite or link doctors from the Doctors page and control public approval.
