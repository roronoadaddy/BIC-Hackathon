# MediBridge release checks

**Hold deployment until the new SQL and real access policies have been reviewed and tested.** No SQL was executed, including on local databases. No live invitations, emergency calls, patient uploads, database changes, push or commit were made during these checks.

[Initial audit, ranked problems and route list](portal-audit.md) covers 58 original pages and 11 API handlers. The approved removal of 11 public demo pages leaves 47 pages and 11 handlers. The three emergency staff routes now render the shared transport workflow. The old practice request table remains untouched.

## Changes by priority

- **Critical** — Verified session and workspace role in Next.js proxy. Retained bearer checks and RLS for data access. Added patient-role checks for recovery and documents. Replaced patient-ID links with in-memory selection at `/doctor/patients/record`. Opening a new tab or reloading that page requires selecting the patient again. Removed provider exception logging from chat.
- **Critical** — Connected the patient directory, transport request form, patient history, staff queue, assignment and progress views. A patient selects a vehicle and confirms phone and pickup. Staff claim it with **Assign to me** and record confirmed changes. Staff must contact the vehicle separately. The app does not automatically dispatch vehicles, notify a driver's device or track live GPS. The open view polls every 20 seconds. Call 102 for emergencies.
- **High** — Added auth callback handling for OTP hashes, authorization codes and recognized session fragments. Kept Google popup handling. Added write guards, timeouts, offline and error messaging. Removed approved practice pages, fictional document examples and fabricated landing-page records. No application dependency was removed or added. The recommendation endpoint now reads the latest completed trained-model result for a signed-in patient through the booking handler. It does not generate a second opinion.
- **Low** — Replaced remote font loading with the same locally served Latin variable family and its license. Updated visible and accessible account labels, responsive wrapping and desktop grids. New private profile photos are resized to a maximum edge of 192 pixels. Existing stored photos were left as they were.

## Checks performed

Lint and production builds passed at baseline, after the critical changes, after auth and demo cleanup, after layout work and after final integration fixes. The last build used the project's normal environment. `git diff --check` passed. Three configured private values were searched for in generated client JavaScript with zero matches. This scan cannot certify external log configuration or future builds.

Headless Edge ran a production Next.js server and an isolated HTTP fixture with synthetic cookie sessions. The fixture stood in for Supabase. Tests intercepted provider calls and simulated successes, failures and conflicts. There were no real external requests for patient care.

- 188 page/role navigations across four roles. 114 wrong-role visits ended at the correct role dashboard. All 38 matching workspace paths stayed in the requested workspace. The 74 accessible page/role combinations were checked at 360, 768, 1024, 1440 and 1920 pixels. No document-level horizontal overflow was detected. These measurements do not prove that every nested element is visible or that populated pages have no overlap.
- The route pass recorded 88 button clicks. A separate pass opened 47 pages and exercised 92 controls and 14 invalid form submissions. It skipped 24 controls and encountered 38 disabled controls. Counts may overlap. No page exceptions were recorded in that pass. The 35 collected link targets included fragments. Direct internal routes were checked for missing responses. The separate static scan found no missing destinations among 114 literal references. Third-party map downloads were blocked. The route pass deliberately returned 503 for API writes.
- 23 targeted checks passed. They covered signed-out and four-role routing, invalid invites, password mismatch, denied patient AI endpoints, oversized and wrong uploads, transport consent, invalid phone, duplicate click, cancellation, staff assignment and progression, emergency recovery warnings in three scripts, empty booking options, booking emergency block, conflict and success with rapid clicks, offline state, failed recovery AI after save, report and prescription AI failures, PDF and CSV downloads, admin fleet feedback and doctor intake viewing.
- Seven additional simulated auth flows passed. These were invite acceptance with password setup, recovery, signup confirmation and password login as each role. A simulated verify response cannot validate real email delivery, OTP expiry, OAuth settings or Supabase cookies in another deployment.
- No claim of exhaustive button, screen-reader, real device, database or medical validation. The source audit covered routes and core workflows. It was not a line-by-line certification of every file.

## Lighthouse results

Mobile navigation of `/patient/appointments`, Lighthouse 13.6.0. Local runs used the same empty patient fixture. Scores are single measurements and vary with hardware and workload.

| Run | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Supplied report | 52 | 100 | 100 | 100 | 1.8 s | 9.1 s | 530 ms | 0.078 |
| Production before | 99 | 100 | 96 | 100 | 1.4 s | 1.4 s | 0 ms | 0.063 |
| Production after | 99 | 100 | 100 | 100 | 0.6 s | 0.6 s | 0 ms | 0.063 |

The supplied report and isolated production runs had different sessions, assets and network conditions. The local baseline already scored 99 for performance. The final run cleared the external font failure and label mismatch. Back/forward cache, legacy JavaScript, dependency-chain and render-blocking insights remain. Retain private response protections. Repeat with populated appointments and real avatars, using the same production host and throttling for each comparison.

## SQL review and staging checklist

1. Compare the deployed migrations with the repository through `20270110002000_admin_ambulance_writes.sql`. Verify the existing recovery review column, optional temperature, booking RPCs and avatar settings. Do not replay existing migrations or run seed data.
2. Review [20270110003000_ambulance_workflow.sql](../supabase/migrations/20270110003000_ambulance_workflow.sql). After approval, apply just this pending migration to staging in Supabase SQL Editor as a single transaction, before enabling the new UI. It adds staff assignment, stage and update time, restricts writes and adds a transition trigger and RLS policies. Existing booked rows enter the Requested stage. Review outstanding real bookings with staff to avoid duplicate assignments. Keep the existing admin close override.
3. In separate staging sessions, create a patient request for a verified vehicle. Race two patients for one vehicle and two staff accounts for one request. Only one reservation and one assignment should succeed. Check concurrent requests by one patient for two different vehicles. Test cancellation before and after acceptance, unavailable vehicle rejection, terminal-state rejection and vehicle release. Verify queue, assigned trips and admin booking joins. Use no real emergency contact numbers during testing.
4. Verify the deployed RLS policies and grants below using independent test accounts. Also verify that service-role secrets are limited to the server. Review application, reverse proxy and Supabase access logs for query strings. App patient-record links no longer carry patient IDs. Supabase REST filters can still contain record IDs and the admin phone action uses a dialing URI. Suppress sensitive request logging at the infrastructure layer.
5. Configure Auth using [the existing Supabase guide](../supabase/README.md), with the deployed Site URL, exact callback and confirm URLs and the invite, recovery and signup templates. Invite a fresh doctor, verify the email and password in a private window, reject a reused link, and check Google login and session expiry. Confirm existing patient accounts cannot be invited as doctors.
6. Test a real booking conflict, physician fallback, emergency block and consent with two staging patients. Check the original answers and **AI-generated, please verify** label in the assigned doctor's view. Verify a real PDF and prescription with de-identified, authorized documents. Check Gemini downtime and the trained model both online and offline. Confirm the deployed model endpoint is reachable from Next.js.
7. Validate keyboard order, zoom, contrast, long Nepali text, slow connections, GPS denial, screen readers and the phone dialer on real devices. Verify no unauthorized patient data or invented fleet, slot or appointment records appear. Ensure staff have an operational process for confirming requests and cancellations before any real use.

### RLS inspection from migration source

| Table | Intended access to verify on staging |
|---|---|
| profiles | Own profile, approved public doctor fields, admin listings. Role writes via privileged functions. |
| doctors | Approved directory, owner and admin access. Approval controlled by admin. |
| doctor_availability | Published schedules for approved doctors, owner writes. |
| appointments | Patient and assigned doctor access, existing admin oversight. Verify direct insert denied and service booking enforces slot uniqueness. |
| appointment_intakes | Patient and assigned approved doctor. Deny unrelated users including admins. |
| check_ins | Patient owner, approved doctor with confirmed visit and existing administrator read policy. Confirm this broad administrator permission is intended before deployment. |
| account_settings | Owner-only preferences, details and private photo. |
| emergency_requests | Legacy patient and emergency policies remain. Review existing records separately. The practice UI was removed. |
| ambulances | Signed-in directory reads. Admin fleet writes through RPCs. |
| ambulance_bookings | Owner reads and cancellation, staff open queue and assigned trips, existing admin oversight. Guarded inserts and transitions require the new migration. |

## File inventory

| Change | Relative path |
|---|---|
| Modified | `app/(auth)/set-password/page.js` |
| Modified | `app/admin/ambulances/ambulance-bookings.js` |
| Modified | `app/admin/ambulances/ambulance-fleet.js` |
| Modified | `app/admin/analytics/analytics-view.js` |
| Modified | `app/admin/doctors/doctor-list.js` |
| Modified | `app/admin/users/user-list.js` |
| Modified | `app/api/admin/doctors/route.js` |
| Modified | `app/api/ai/recommend-doctor/route.js` |
| Modified | `app/api/ai/recovery-summary/route.js` |
| Modified | `app/api/dr-setu/chat/route.js` |
| Modified | `app/auth/callback/page.js` |
| Removed with approval | `app/demo/doctor/help/page.js` |
| Removed with approval | `app/demo/doctor/page.js` |
| Removed with approval | `app/demo/doctor/personalization/page.js` |
| Removed with approval | `app/demo/doctor/profile/page.js` |
| Removed with approval | `app/demo/doctor/settings/page.js` |
| Removed with approval | `app/demo/patient/help/page.js` |
| Removed with approval | `app/demo/patient/page.js` |
| Removed with approval | `app/demo/patient/personalization/page.js` |
| Removed with approval | `app/demo/patient/profile/page.js` |
| Removed with approval | `app/demo/patient/reports/page.js` |
| Removed with approval | `app/demo/patient/settings/page.js` |
| Modified | `app/doctor/patients/[id]/page.js` |
| Modified | `app/emergency/dashboard/page.js` |
| Modified | `app/emergency/requests/page.js` |
| Modified | `app/emergency/tracking/page.js` |
| Modified | `app/globals.css` |
| Modified | `app/layout.js` |
| Modified | `app/loading.js` |
| Modified | `app/not-found.js` |
| Removed with approval | `components/demo/demo-shell.js` |
| Modified | `components/layouts/app-shell.js` |
| Modified | `components/layouts/role-shell.js` |
| Modified | `components/personalization/personalization-panel.js` |
| Modified | `components/personalization/theme-provider.js` |
| Modified | `components/providers/portal-store.js` |
| Modified | `components/shared/appointment-card.js` |
| Modified | `components/shared/auth-form.js` |
| Modified | `components/shared/help-support.js` |
| Modified | `components/shared/sign-out-button.js` |
| Modified | `components/ui/doctor-badge.js` |
| Modified | `components/ui/dr-setu-chat.jsx` |
| Modified | `components/ui/landing-page.js` |
| Modified | `components/ui/primitives.js` |
| Modified | `constants/workspace.js` |
| Modified | `features/appointments/appointments-view.js` |
| Modified | `features/dashboard/doctor-dashboard.js` |
| Modified | `features/emergency/ambulance-finder.js` |
| Removed with approval | `features/emergency/emergency-demo.js` |
| Modified | `features/history/care-timeline.js` |
| Modified | `features/patients/flagged-check-ins.js` |
| Modified | `features/patients/patient-detail.js` |
| Modified | `features/patients/patient-list.js` |
| Modified | `features/profile/profile-details.js` |
| Modified | `features/profile/profile-form.js` |
| Modified | `features/profile/settings.js` |
| Modified | `features/recovery/recovery-view.js` |
| Removed with approval | `features/reports/demo-explanations.js` |
| Modified | `features/reports/document-explanation.js` |
| Modified | `features/reports/document-labels.js` |
| Modified | `features/reports/document-workspace.js` |
| Modified | `lib/ai/document-handler.js` |
| Modified | `lib/ai/dr-setu-knowledge.js` |
| Modified | `lib/ai/explain.js` |
| Modified | `lib/booking-server.js` |
| Modified | `lib/supabase/client.js` |
| Modified | `lib/supabase/server.js` |
| Added | `docs/portal-audit.md` |
| Added | `features/emergency/transport.js` |
| Added | `proxy.js` |
| Added | `public/fonts/plus-jakarta-sans-LICENSE.txt` |
| Added | `public/fonts/plus-jakarta-sans.woff2` |
| Added | `supabase/migrations/20270110003000_ambulance_workflow.sql` |
| Added | `docs/portal-verification.md` |
