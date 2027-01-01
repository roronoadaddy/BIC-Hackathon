# TASKS.md — two builders, two AI agents, a few hours

Base state: `main` is clean at `25ad403`. No new test files. The design is frozen — no
visual or class-name changes. The database is the security boundary; existing migrations
are frozen and new ones are new files only. Data is fictional.

## 1. Person A — AI explainer

Must-have, in order:

1. `POST /api/ai/analyze-report` and `POST /api/ai/explain-prescription` call Gemini for
   real through `lib/ai/gemini.js` and `lib/ai/prompts.js`. JSON in, JSON out, never a
   diagnosis, 400 on bad input, 503 when `GEMINI_API_KEY` is missing, never echo the key.
2. Replace the hardcoded `explanations` object in `features/reports/explain-report.js`
   with that call. Keep the four cards, the loading state, the "not a diagnosis" panel
   and the "Use sample document" fallback working without a key. The copy that claims the
   file "is not sent or analyzed" is now false — correct that line in your own file.
3. Errors a person can act on in the existing banner; keep `requireOnline` in play.

Skip if time runs out: `recommend-doctor` and `recovery-summary`, PDF parsing beyond
sending the file, streaming, documents/private storage.

## 2. Person B — unfinished flows, then demo polish

Must-have, in order:

1. **Emergency requests persist.** One new migration (table + policies) and wiring in
   `features/emergency/emergency-demo.js` for the patient (insert) plus the `/emergency/*`
   workspace (list, advance a stage). A request survives a reload for the patient who
   made it; the workspace only sees its own visitors' rows.
2. **Doctor approval in admin.** One new migration adding `doctors.approved boolean not
   null default true` plus a policy so a patient only sees approved doctors; then
   `app/admin/doctors` opens a real list with an approve action and `app/admin/users`
   lists real profiles with roles. Promote your own test account with one `update
   profiles set role = 'admin'` in the SQL Editor — no code for that.
3. **Polish.** Delete a check-in (`features/recovery/recovery-view.js` + one store
   method); delete the dead `app/api/appointments/route.js` stub (the app writes through
   PostgREST); fix the empty/error states you hit while testing.

Skip if time runs out: private storage/documents, maps or routing, notifications, adding
the new tables to `supabase/seed.sql` and `supabase/checks.sql`.

## 3. Files each may edit — no path appears twice

**Person A**

- `lib/ai/gemini.js`, `lib/ai/prompts.js`
- `app/api/ai/analyze-report/route.js`, `app/api/ai/explain-prescription/route.js`
  (the other two routes in that folder are A's if time allows)
- `app/patient/reports/page.js`, `app/patient/prescriptions/page.js`
- `features/reports/explain-report.js` and any new file in `features/reports/`
- New files only inside `lib/ai/` and `features/reports/`.

**Person B**

- `app/api/appointments/route.js`
- `app/admin/dashboard/page.js`, `app/admin/users/page.js`, `app/admin/doctors/page.js`
- `app/patient/emergency/page.js`, `app/emergency/{dashboard,requests,tracking}/page.js`
- `features/emergency/**`, `features/recovery/recovery-view.js`
- `components/providers/portal-store.js`
- `supabase/migrations/<new-timestamp>_<name>.sql` (new files only), `supabase/README.md`, `README.md`
- `supabase/checks.sql` (append at the end only, if time allows)
- New files only inside `app/admin/`, `features/emergency/`, `supabase/migrations/`.

A may **read** `components/providers/portal-store.js` (`usePortal()`), `components/ui/*`
and `constants/workspace.js`; reading is fine, editing is not.

## 4. Shared files — one owner each, ask before touching

| File | Owner |
| --- | --- |
| `package.json`, `package-lock.json` | B (prefer adding nothing) |
| `proxy.js` | B |
| `app/globals.css` | B |
| `app/*/layout.js`, `components/layouts/**` | B |
| `components/ui/**`, `components/shared/**` | B |
| `lib/supabase/**`, `lib/utils.js`, `lib/forms.js`, `constants/**` | B |
| `supabase/migrations/20270101000000_*.sql`, `20270102000000_*.sql` | frozen — nobody |
| `supabase/seed.sql` | frozen (A never, B only to add new rows at the end) |
| `DESIGN.md`, `AGENTS.md` | B |
| `.env.local` | each their own (gitignored; A adds `GEMINI_API_KEY`) |

## 5. Contract — agree before either side codes

- **AI route** (A defines it; only A consumes it): request
  `{ fileName, mimeType: "application/pdf" | "image/jpeg" | "image/png", data: <base64, no data: prefix> }`,
  response `{ summary, medicines, unusualValues, questions: string[] }`, failure `{ error: string }` with 400/503.
- **`emergency_requests`** (B): `id uuid pk`, `patient_id uuid → profiles(id)`,
  `location text not null`, `stage smallint not null default 0 check (stage between 0 and 3)`,
  `created_at`, `updated_at`. A patient reads and writes only their own rows.
- **Frozen schema**: no column renames or drops on `profiles`, `doctors`,
  `doctor_availability`, `appointments`, `check_ins`. `doctors.approved` defaults to
  `true` so the directory does not empty out.
- New migrations are new timestamped files (`20270103…`), applied in the Supabase SQL
  Editor; nobody edits an applied migration.
- If either of you needs a line in the other's file, stop and ask in chat instead.

## 6. Dependencies

None. `@google/genai` is already installed. A adds `GEMINI_API_KEY=…` to their own
`.env.local`. If a package really is needed, B installs it on `main` first so both
branches rebase onto it.

## 7. Git

```
git checkout main && git pull            # clean base: 25ad403
git checkout -b feat/ai-explainer        # A
git checkout -b feat/flows-admin         # B
```

- One small commit per task, e.g. `feat(ai): call Gemini from analyze-report`.
- `npm run build` before every push; never commit `.env.local`.
- **A merges first** (self-contained files), then B runs `git rebase main`, re-runs the
  build, and merges.
- Keep `npm run lint` clean in your own files; do not reformat files you do not own.

## 8. Paste this to Person A's agent

```
You work in the MediBridge Next.js app. Read medibridge/TASKS.md first, then work on branch
feat/ai-explainer only.

Your goal: connect the AI explainer for real (Person A's list in TASKS.md).

You may edit ONLY: lib/ai/**, app/api/ai/**, app/patient/reports/page.js,
app/patient/prescriptions/page.js, features/reports/**.
Every other file is off limits. If you need to change anything else — components/ui,
components/shared, app/globals.css, proxy.js, lib/supabase, lib/utils.js, constants/**,
package.json — stop and ask first. Read components/providers/portal-store.js for
usePortal() but do not edit it.

Rules: keep every class name and all copy as it is (no redesign); never put a key in code
or in a commit; never add a dependency without asking; do not create test files.
The response shape is in TASKS.md §5.

Definition of done: a real file upload produces a real explanation, a missing key or a
model error shows the banner, the sample-document button still works, `npm run lint` is
clean and `npm run build` passes. Commit small, run the build before each push, and tell
me every file you touched that is not on your list.
```

## 9. Paste this to Person B's agent

```
You work in the MediBridge Next.js app. Read medibridge/TASKS.md first, then work on
branch feat/flows-admin only.

Your goal: Person B's list in TASKS.md — saved emergency requests, doctor approval in the
admin screens, then polish. Must-haves first, in order.

You may edit ONLY: app/api/appointments/route.js, app/admin/**/*.js,
app/patient/emergency/page.js, app/emergency/**/*.js, features/emergency/**,
features/recovery/recovery-view.js, components/providers/portal-store.js,
supabase/migrations/<new files>.sql, supabase/README.md, README.md, and the end of
supabase/checks.sql.
Every other file is off limits. If you need a line elsewhere — components/ui,
components/shared, components/layouts, app/globals.css, proxy.js, lib/supabase, lib/utils.js,
constants/**, package.json — stop and ask first.

Rules: new migrations are new timestamped files; never edit an applied migration and never
rename or drop an existing column. `doctors.approved` must default to true. Keep every
class name and all copy as it is (no redesign); all data stays fictional;
no test files, no new dependencies.

Definition of done: an emergency request is still there after a reload, an admin account
can approve a doctor and a patient no longer sees unapproved ones, `npm run lint` is clean
and `npm run build` passes. Commit small, run the build before each push, and tell me
every file you touched that is not on your list.
```
