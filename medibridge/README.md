# MediBridge

MediBridge is a JavaScript-only Next.js App Router starter for patient, doctor,
emergency, and admin workspaces. Application code lives at the repository root;
there is no `src/` directory.

## Getting started

1. Install dependencies with `npm install`.
2. Ensure `.env.local` has the Supabase URL and publishable key shown in
   `.env.example`. `.env.local` is ignored by Git; do not commit it.
3. Complete the Supabase Auth URL/provider setup and apply the profile migration
   described in [supabase/README.md](./supabase/README.md).
4. Start the development server with `npm run dev`.

The app runs at [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the development server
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
Auth. The patient and doctor workspaces read and write Supabase tables
(`profiles`, `doctors`, `doctor_availability`, `appointments`, `check_ins`)
under row-level security — see `supabase/README.md` for the migrations, the
fictional seed data (`seed.sql`) and the security checks (`checks.sql`).

The AI explanation endpoints are not wired to a live service yet, so
`/patient/reports` and `/patient/prescriptions` still show sample text, and the
ambulance request is a walk-through that dispatches nothing. Those API handlers
return HTTP 501 until implemented. Do not use the emergency pages as a
substitute for local emergency services.

Every new signup is a patient. A doctor account is created by promoting an
account in SQL; see `seed.sql`.
