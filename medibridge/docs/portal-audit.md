What this repo does: MediBridge supports patient care, doctor appointments, administration and emergency transport in a Next.js app using Supabase and AI services. Assumed load is one clinic with overlapping requests, intermittent mobile connectivity and sensitive patient records.

## Step 1 · Ponytail audit of 63704ab

### Critical · must fix

1. `supabase/migrations/20270110001000_ambulance_bookings.sql:53-79` grants direct insert and status writes. A user can complete their own trip or book an unavailable unit. Restrict transitions, check role, availability and ownership in a single transaction. Otherwise a busy vehicle can be released prematurely.
2. `features/emergency/ambulance-finder.js:68-78`, `app/emergency/requests/page.js:9` and `features/emergency/emergency-demo.js` use two incompatible queues. The directory ignores reservations and practice progress cannot dispatch a vehicle. Use one booking ledger, staff acceptance and explicit Call 102 guidance. Otherwise a request may appear to have reached a driver.
3. `features/patients/patient-list.js:24` and `features/patients/flagged-check-ins.js:18` put patient IDs in links. `app/api/dr-setu/chat/route.js:186,209` logs provider errors. Keep record selection in the authenticated UI and keep raw exceptions out of logs to avoid disclosure.
4. `components/layouts/app-shell.js:65-71`, `lib/ai/document-handler.js:55`, `app/api/ai/recovery-summary/route.js:56` rely on a client redirect or login alone. Enforce the requested workspace on the server and patient role for patient AI. Otherwise authenticated non-patients can call patient tools. RLS is still required.

### High · should fix

5. `app/auth/callback/page.js:20-32` requires token hashes outside the popup. Default links with a code or session fragment can fail. Handle verified email session formats and restrict destinations. Otherwise invited users and password recovery can get stuck.
6. `components/providers/portal-store.js:84-180` loads every collection for each role, including unused legacy requests. A failed unrelated query blocks all work. Scope reads, bound waiting, clear stale data on account changes and expose retry.
7. `components/shared/appointment-card.js:69-83` lacks an in-flight lock. Repeated decisions can race. Disable sibling actions during writes and retain database conditions.
8. `app/api/dr-setu/chat/route.js:150-186` sends unbounded public input to an external AI service. Bound input, validate roles and keep the public help fallback when the provider fails.
9. `app/demo/`, `components/demo/demo-shell.js`, `features/reports/demo-explanations.js`, `features/reports/document-workspace.js:60`, `components/ui/landing-page.js:330` expose fictional records alongside live care. Remove approved demo-only paths, branches and chat links. Otherwise visitors may confuse examples with personal records.
10. `app/api/ai/recommend-doctor/route.js:1` always returns 501. Reuse the existing trained routing service with role checks and emergency handling. Otherwise direct requests never work.

### Low · nice to have

11. `components/layouts/app-shell.js:191` account label omits visible initials. Align names for voice control. Check avatar sizing and page loading before adding dependencies.
12. `app/globals.css` and `components/layouts/app-shell.js` need long-text and viewport checks beyond the empty state. Keep visible focus and avoid unreadably wide text on desktop.

## Route inventory before edits

| Path | Source |
|---|---|
| `/forgot-password` | `app/(auth)/forgot-password/page.js` |
| `/login` | `app/(auth)/login/page.js` |
| `/register` | `app/(auth)/register/page.js` |
| `/reset-password` | `app/(auth)/reset-password/page.js` |
| `/set-password` | `app/(auth)/set-password/page.js` |
| `/` | `app/(public)/page.js` |
| `/admin/ambulances` | `app/admin/ambulances/page.js` |
| `/admin/analytics` | `app/admin/analytics/page.js` |
| `/admin/dashboard` | `app/admin/dashboard/page.js` |
| `/admin/doctors` | `app/admin/doctors/page.js` |
| `/admin/help` | `app/admin/help/page.js` |
| `/admin/personalization` | `app/admin/personalization/page.js` |
| `/admin/profile` | `app/admin/profile/page.js` |
| `/admin/settings` | `app/admin/settings/page.js` |
| `/admin/users` | `app/admin/users/page.js` |
| `/api/admin/doctors` | `app/api/admin/doctors/route.js` |
| `/api/ai/analyze-report` | `app/api/ai/analyze-report/route.js` |
| `/api/ai/explain-prescription` | `app/api/ai/explain-prescription/route.js` |
| `/api/ai/recommend-doctor` | `app/api/ai/recommend-doctor/route.js` |
| `/api/ai/recovery-summary` | `app/api/ai/recovery-summary/route.js` |
| `/api/appointments/details` | `app/api/appointments/details/route.js` |
| `/api/appointments/options` | `app/api/appointments/options/route.js` |
| `/api/appointments` | `app/api/appointments/route.js` |
| `/api/doctor/avatar` | `app/api/doctor/avatar/route.js` |
| `/api/dr-setu/chat` | `app/api/dr-setu/chat/route.js` |
| `/api/site-data` | `app/api/site-data/route.js` |
| `/auth/callback` | `app/auth/callback/page.js` |
| `/auth/confirm` | `app/auth/confirm/page.js` |
| `/demo/doctor/help` | `app/demo/doctor/help/page.js` |
| `/demo/doctor` | `app/demo/doctor/page.js` |
| `/demo/doctor/personalization` | `app/demo/doctor/personalization/page.js` |
| `/demo/doctor/profile` | `app/demo/doctor/profile/page.js` |
| `/demo/doctor/settings` | `app/demo/doctor/settings/page.js` |
| `/demo/patient/help` | `app/demo/patient/help/page.js` |
| `/demo/patient` | `app/demo/patient/page.js` |
| `/demo/patient/personalization` | `app/demo/patient/personalization/page.js` |
| `/demo/patient/profile` | `app/demo/patient/profile/page.js` |
| `/demo/patient/reports` | `app/demo/patient/reports/page.js` |
| `/demo/patient/settings` | `app/demo/patient/settings/page.js` |
| `/doctor/appointments` | `app/doctor/appointments/page.js` |
| `/doctor/dashboard` | `app/doctor/dashboard/page.js` |
| `/doctor/follow-ups` | `app/doctor/follow-ups/page.js` |
| `/doctor/help` | `app/doctor/help/page.js` |
| `/doctor/patients/[id]` | `app/doctor/patients/[id]/page.js` |
| `/doctor/patients` | `app/doctor/patients/page.js` |
| `/doctor/personalization` | `app/doctor/personalization/page.js` |
| `/doctor/profile` | `app/doctor/profile/page.js` |
| `/doctor/schedule` | `app/doctor/schedule/page.js` |
| `/doctor/settings` | `app/doctor/settings/page.js` |
| `/doctors` | `app/doctors/page.js` |
| `/emergency/dashboard` | `app/emergency/dashboard/page.js` |
| `/emergency/profile` | `app/emergency/profile/page.js` |
| `/emergency/requests` | `app/emergency/requests/page.js` |
| `/emergency/settings` | `app/emergency/settings/page.js` |
| `/emergency/tracking` | `app/emergency/tracking/page.js` |
| `/patient/appointments` | `app/patient/appointments/page.js` |
| `/patient/dashboard` | `app/patient/dashboard/page.js` |
| `/patient/emergency` | `app/patient/emergency/page.js` |
| `/patient/find-doctors/[id]/book` | `app/patient/find-doctors/[id]/book/page.js` |
| `/patient/find-doctors/[id]` | `app/patient/find-doctors/[id]/page.js` |
| `/patient/find-doctors` | `app/patient/find-doctors/page.js` |
| `/patient/help` | `app/patient/help/page.js` |
| `/patient/history` | `app/patient/history/page.js` |
| `/patient/personalization` | `app/patient/personalization/page.js` |
| `/patient/prescriptions` | `app/patient/prescriptions/page.js` |
| `/patient/profile` | `app/patient/profile/page.js` |
| `/patient/recovery` | `app/patient/recovery/page.js` |
| `/patient/reports` | `app/patient/reports/page.js` |
| `/patient/settings` | `app/patient/settings/page.js` |

## Evidence and limits

The supplied mobile appointments report scored 52 / 100 / 100 / 100. A local production run with synthetic cookie sessions and a loopback service scored 99 / 100 / 96 / 100, with 1.4 s LCP and 0 ms TBT. These are different environments. The supplied report flags development JS, CSS, avatar delivery, long tasks, dependency chains, label mismatch and back/forward cache limits. Keep private responses uncached.

Inspected migrations for RLS declarations on profiles, doctors, doctor_availability, appointments, appointment_intakes, check_ins, account_settings, emergency_requests, ambulances and ambulance_bookings. This does not establish deployed policy behavior. No SQL was executed.

**Verdict** — fix the transport and privacy boundaries before release. The leanest change replaces the practice queue, removes eleven approved demo pages and reuses the directory, map and status controls. Estimate hundreds of demo lines removable, zero new application dependencies. Keep the legacy database records and all safety guidance.

**Not checked** — the first fixture pass requested 58 page paths in each of four roles. The fixture returned malformed doctor keywords and profile cardinality in some views. Only four button clicks were recorded. This is not an exhaustive action test. Real email, hosted RLS, live dispatch, uploaded patient records and external AI are outside these checks.
