# MediBridge storage migration

The [line inventory](storage-inventory.md) refers to the original medibridge tree at a0e64ab.
It covers tracked source, configuration, SQL and embedded SQL examples. The inventory groups
search hits per path, including incidental matches in comments and array conversions.
Dependencies, generated output, credentials and sibling projects are outside this audit.

## Persistence map

| Original source and lines | Previous behavior | Destination |
|---|---|---|
| components/personalization/theme.js 1–7 and theme-provider.js 10–58 | One shared palette, four legacy keys, storage event listener and memory fallback | account_settings.preferences via partial upserts. Signed-in changes apply on next sign-in elsewhere. Demo previews expire. |
| features/profile/profile-details.js 18, 56, 65 | Per-user medical and personal fields in browser storage | account_settings.details, explicitly saved or cleared. Owner-only RLS. |
| features/profile/profile-form.js 38, 92, 95 and components/layouts/app-shell.js 75, 81 | Patient image data URL and browser event | account_settings.photo, up to 2 MiB decoded. Base64 adds about one third in transfer size. Loaded at workspace start and explicit refresh. |
| lib/supabase/client.js 3–9, lib/supabase/server.js 1–16 and proxy.js 36–55 | SSR browser/session cookie readers and writers | Supabase Auth in tab memory, same-origin bearer requests, server getUser verification and database RLS. Cookie proxy removed. |
| app/auth/callback/route.js 52–53, app/auth/confirm/route.js 24, app/(auth)/set-password/page.js 10–17 | Cookie-based redirects and invitation session | OTP verification and client navigation in one tab. Google popup returns the one-use PKCE code to its opener. Private metadata titles replaced with generic ones. |
| app/api/admin/doctors/route.js 284–285 and app/api/doctor/avatar/route.js 103–106 | Public professional pictures with year-long caching | Remain in Supabase Storage doctor-avatars. New uploads request zero cache lifetime. Existing public objects retain their metadata. |
| components/providers/portal-store.js 72–150, 184–214 and database entries in the inventory | Workspace rows and derived indexes | Existing Supabase tables and RPCs remain authoritative. React renders transient snapshots. No durable offline queue. |
| All other transient state entries in the inventory | Form inputs, loading state, chat, demo samples, unsaved files, navigation, lookup maps, computed charts and system preferences | These are transient or source constants. No database writes for unsaved input, unconsented files or chat. Existing Gemini and classifier calls remain external processing. |

No application use of sessionStorage, IndexedDB, AsyncStorage, service worker caches or filesystem data stores was found.
The app still needs RAM for rendering, session credentials and drafts. No durable application state is saved by the client.
Browser history, public assets, external identity-provider cookies and explicit exports (analytics PDF at
app/admin/analytics/analytics-view.js 327 and clipboard at features/profile/profile-details.js 76) are outside application persistence.
Next's rendering cache contains no account-specific database reads. Authenticated application fetches use no-store.

## SQL audit

The original 16 SQL files comprised 10 migrations with 9 distinct versions, four diagnostic/test scripts,
one seed and one standalone ALTER script. No raw runtime SQL was found outside Postgres. The README
admin bootstrap is an environment-specific assignment, not a schema change. Seeds and rollback tests stay separate.

- Both January 8 scripts used 20270108000000. The avatar grant keeps that version. Recovery booking moves to 20270108001000 without changing its SQL.
- supabase/ai_logs/recovery_review.sql 5–7 is already covered by the recovery booking migration at 5–7. Skip the standalone script.
- The previous setup list omitted recovery booking. Its service-role booking path supersedes old direct inserts in checks.sql. Tests now exercise the intended roles. Fixed an ambiguous patient ID variable in seed.sql.
- 20270109000000 adds account_settings. The starting schema had 7 application tables and 27 active policies. Fresh replay now produces 11 migrations, 8 public tables, 28 policies, 18 public functions, 3 application triggers, 14 public indexes including constraints, and one public doctor bucket.
- Tables are profiles, doctors, doctor_availability, appointments, check_ins, emergency_requests, appointment_intakes and account_settings. Private settings never join the public directory.

## Rollout

1. Run [SQL Editor status](../supabase/sql_editor_status.sql) and compare with the [ordered setup](../supabase/README.md). Markers are indicative. Review partial objects and grants before running any script. SQL Editor runs do not populate CLI history automatically.
2. Apply missing files once in order. Recheck status. If booking already exists under the old name, reconcile the CLI history before db push. Never blindly replay the booking table creation.
3. Update all three email templates using the setup guide. Test a fresh invitation, recovery, signup and Google popup against the deployed origin. Full reload or a new tab requires another login.
4. Existing browser-only data cannot be recovered by SQL. Before retiring an old installation, let users retain any desired details and original image. Re-enter them after login. Clear old site data only after verifying saved values. This version neither reads nor deletes old browser data.
5. Run check_account_settings.sql only on a disposable test database. It creates temporary test identities inside a rolled-back transaction. Use fictional users for checks.sql.

## Verification

Local PGlite replay used stub Supabase roles, Auth functions and Storage tables. All migrations ran,
25 existing checks passed, the new settings test passed and all 11 schema markers were present.
Chromium with mocked provider responses exercised login, private detail save/clear, photo upload, theme save,
empty cookies and Web Storage/IndexedDB, reload sign-out, popup callback and email callback navigation.
Lint and production build completed. Hosted migrations, real email delivery, provider sessions, deployed
cache behavior and actual remote migration history have not been verified.
