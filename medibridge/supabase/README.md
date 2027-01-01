# Supabase setup

## Authentication

1. Create or select the Supabase project and set `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. The server and browser
   clients also accept `NEXT_PUBLIC_SUPABASE_ANON_KEY` for older projects. Set
   `SUPABASE_SERVICE_ROLE_KEY` from the project's API settings for server-side
   doctor invitations, avatar updates, reservations and recovery review writes. Never expose or prefix this key with
   `NEXT_PUBLIC_`.
2. In **Authentication → URL Configuration**, set the local Site URL to
   `http://localhost:3000` and add these to Redirect URLs:
   `http://localhost:3000/auth/callback`,
   `http://localhost:3000/auth/callback?next=/reset-password`, and
   `http://localhost:3000/auth/confirm`. Add equivalent URLs for each deployed
   origin. Set Site URL to the production origin (HTTPS) when deploying.
3. Keep email/password sign-in enabled under **Authentication → Providers**.
   With email confirmations enabled, users must follow the confirmation link
   before logging in. Password reset emails and doctor invitations use the same
   email provider. Configure SMTP for reliable delivery outside development.
   In **Authentication → Email Templates → Invite user**, set the subject to
   **Your MediBridge doctor invitation** and use this HTML:

   ```html
   <h2>Join MediBridge</h2>
   <p>You have been invited to join MediBridge as a doctor. Accept your
      invitation to set a password and open your doctor workspace.</p>
   <p><a href="{{ .SiteURL }}/auth/confirm#token_hash={{ .TokenHash }}&amp;type=invite"
         style="display:inline-block;padding:12px 18px;background:#07594f;color:#fff;border-radius:8px;text-decoration:none">
      Accept invitation
   </a></p>
   ```

   Use the Site URL without a trailing slash. The link opens that origin even
   when the admin uses another development or preview URL. Set the Reset Password and Confirm Signup
   templates to link directly to these URLs respectively (use &amp; in HTML).

   ```html
   <a href="{{ .SiteURL }}/auth/callback#token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>
   <a href="{{ .SiteURL }}/auth/callback#token_hash={{ .TokenHash }}&amp;type=signup">Confirm email</a>
   ```

   Request fresh links after this change. Google uses a popup so the initiating
   tab can exchange its own code. Allow popups and keep the original tab open.
   Supabase stores sessions in cookies shared by tabs on this origin.

   For Gmail custom SMTP, use
   `smtp.gmail.com`, port `587` (STARTTLS), the sending Gmail address as the
   sender and username, **MediBridge** as the sender name, and a Google App
   Password from an account with 2-Step Verification enabled. Save the
   credentials only in the Supabase dashboard. Check Auth rate limits if email
   delivery is still throttled after enabling custom SMTP.

   After saving the template, invite a fresh test address through **Admin →
   Doctors** and open the new email in a private browser window. The link should
   finish on `/set-password` without an auth error. Enter and confirm a password
   of at least eight characters, then open the doctor workspace. An already
   onboarded doctor can use password recovery to regain access.
4. Enable Google under **Authentication → Providers**. Keep the Google OAuth
   client ID and secret in Supabase; the app only needs its existing Supabase
   URL and publishable key. In Google Cloud, the authorized redirect URI must
   be the Supabase callback URL displayed in the Google provider settings. The
   app's `/auth/callback` URL belongs in Supabase's Redirect URLs from step 2.

## Database changes

SQL schema changes are recorded as timestamped, append-only files in
`supabase/migrations/`. Apply them in order in the Supabase SQL Editor, or link
the Supabase CLI to the project and run `supabase db push`. Do not apply the
same migration twice in the SQL Editor.

1. `20270101000000_create_profiles.sql` — the `profiles` table, row-level
   security for the owner, and the trigger that adds a profile on signup.
2. `20270102000000_workspace_schema.sql` — `role` and `city` on `profiles`,
   plus `doctors`, `doctor_availability`, `appointments` and `check_ins`, their
   policies and grants, the booking rules, and the same-trigger replacement that
   makes every new signup a patient.
3. `20270103000000_emergency_requests.sql` — the `emergency` role and persistent
   emergency requests. Patients can create and read their own requests; emergency
   staff share one queue and can advance each request one stage. This is a demo
   workflow and does not contact dispatch services.
4. `20270103001000_doctor_approval.sql` — `doctors.approved`, defaulting to
   `true`, plus policies that hide unapproved doctor records and profiles from
   patients and an admin-only approval function.
5. `20270104000000_admin_patient_privacy_public_doctors.sql` — admin-managed
    user roles, admin access to patient appointments and check-ins, private
    patient profile rows, confirmed-care doctor access, and a public directory
    containing approved professional doctor information (never auth emails).
6. `20270105000000_admin_doctor_invites_and_avatars.sql` — admin-only doctor
   onboarding functions, qualifications and biography fields, plus the public
   `doctor-avatars` Storage bucket. The app's server route uses the service-role
   key to invite doctors and upload photos; clients cannot upload to the bucket.
7. `20270106000000_require_complete_doctor_approval.sql` — ensures doctor
   approval also requires qualifications at the database boundary, not only in
   the admin form.
8. `20270107000000_grant_doctor_onboarding_read_columns.sql` — grants the
   server-only service role the narrow profile columns needed to verify an
   existing account and read its current avatar path.
9. `20270108000000_doctor_self_service_avatar.sql` — permits the server-only
   avatar endpoint to update only `doctors.avatar_path` for an authenticated
   doctor.
10. `20270108001000_recovery_booking.sql` — recovery reviews and visit intake.
    Previously named `20270108000000_recovery_booking.sql`. Check for an
    existing installation before applying. Do not replay an installed copy.
11. `20270109000000_private_account_settings.sql` — owner-only preferences,
    details and private profile photo. Deploy before the new UI.

12. `20270110000000_ambulances.sql` creates the ambulance directory.
13. `20270110001000_ambulance_bookings.sql` creates the transport booking ledger.
14. `20270110002000_admin_ambulance_writes.sql` adds admin fleet management.
15. `20270110003000_ambulance_workflow.sql` enforces staff assignment and trip transitions.
16. [Protect reviews and visit status](migrations/20270111000000_protect_reviews_and_visit_status.sql)
    limits patient inserts to unreviewed or pending entries. Only the server
    attaches generated reviews. Existing data stays unchanged. Past appointments
    cannot be confirmed, declined or cancelled. Deploy the updated recovery route
    with its server credential before applying this migration.

The status query checks selected markers. Verify the four transport migrations
separately against the migration history.

Run [sql_editor_status.sql](sql_editor_status.sql) first and after changes.
If either old version 20270108000000 was manually installed, compare the
actual objects and the CLI history separately before any automated push.

If an earlier run of the workspace migration stopped with
`relation "public.appointments" does not exist` while creating `is_my_patient`,
the profile migration has already run. The corrected workspace migration creates
that helper after `appointments` and can be retried for this specific failure.
Before retrying, check that no later workspace tables were partially created:

```sql
select name, to_regclass('public.' || name) as relation
from (values
  ('profiles'),
  ('doctors'),
  ('doctor_availability'),
  ('appointments'),
  ('check_ins')
) as expected(name);
```

If any of `doctors`, `doctor_availability`, `appointments` or `check_ins` already
exists, stop rather than rerunning the whole migration and reconcile the
database state first. Do not rerun `20270101000000_create_profiles.sql`.
For a read-only inventory of the expected tables, columns, RLS, policies,
indexes, and triggers, run [`diagnose_workspace_schema.sql`](./diagnose_workspace_schema.sql)
in the SQL Editor. To determine whether later emergency, privacy, and doctor
onboarding migrations are already present, run
[`check_remaining_migrations.sql`](./check_remaining_migrations.sql).
Inspect both results before deciding how to continue.

Row-level security and narrowly scoped database functions are the security
boundary. A patient's profile is visible to that patient and admins. A doctor
cannot read patient profile rows; after a confirmed appointment, a doctor gets
only the patient's name through a restricted function and can read recovery
check-ins. Admins can review patient profiles, appointments and check-ins.
approved doctor professional details and availability are public; account
emails are never included. Admin role changes run through an admin-checked
function, and the last admin cannot be demoted. A booking must be a future time
in one of the four slots on a day an approved doctor actually works.
Doctor account emails stay in Supabase Auth and are not returned by the public
directory. Doctor photos are public professional information; doctors can
upload their own photo through an authenticated server route, and admins can
set one during onboarding.

## Test accounts and fixtures

`seed.sql` contains only fictional patient check-ins. It does not create auth
users or doctor profiles:

1. Register a test patient and an admin account. Every public signup starts as
   a patient.

Bootstrap the first admin once, after registering that account. Replace the
example address and confirm that the statement returns exactly one row:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('admin@example.com')
returning p.id, p.full_name, p.role;
```

2. In **Admin → Doctors**, add two test doctors using real email addresses you
   control. The first doctor should be available Monday, Wednesday and Friday;
   the second Tuesday, Thursday and Saturday. Approve both profiles and leave
   appointment requests enabled. Invitations link to password setup.
3. As the patient, request an appointment with each doctor on a matching day.
   As doctor 1, confirm the request; leave doctor 2's request pending.
4. Update the patient email in `seed.sql` and run it to add fictional recovery
   check-ins.
5. Set the patient, doctor 1 and doctor 2 emails at the top of `checks.sql` and
   run it. Optionally register and promote `admin@example.com` to exercise admin
   history and role-change checks.

Admins manage patient, emergency and admin roles in **Admin → Users**. Doctor
accounts must be created from **Admin → Doctors**, where the admin provides
the professional details, schedule and optional photo. Admins can publish
approved profiles there and update an existing doctor account without another
invitation. Patient accounts cannot be converted into doctor accounts, which
preserves patient access boundaries.

`checks.sql` tests public doctor visibility, patient profile isolation, and
appointment/check-in policies. The script rolls its test changes back. It
impersonates users the same way PostgREST does, so it exercises the actual
policies. It also verifies that admins cannot create doctors by changing a
patient's role.

For a fuller interface preview, [`demo_seed.sql`](./demo_seed.sql) adds
fictional profiles, two approved demo doctors, future appointment requests and
intakes, recovery check-ins, and private patient preferences. It requires two
test patient accounts and two doctor accounts created through **Admin →
Doctors**. Then replace the four email addresses at the top of the file before
running it in the Supabase SQL Editor. Use only disposable test accounts: it
changes their names and doctor details, replaces the selected doctors'
availability, and overwrites the patients' saved preferences and private
details. It is safe to rerun for the same accounts, but does not create users
or change roles.

Doctor directory searches also map the listed diagnosis labels to their
specialties. These are search labels only: they do not diagnose patients or
change the clinical recommendation flow.

The demo seed deliberately leaves ambulance services and transport bookings
empty: their phone numbers and map locations are actionable and should not be
fabricated. It creates only future appointments because the database rejects
past bookings. Do not use either seed file with production or real patient data.

After applying the doctor onboarding and self-service avatar migrations, run
[`check_doctor_onboarding.sql`](./check_doctor_onboarding.sql) in the SQL Editor.
Replace its `doctor@example.com` placeholder with the test doctor's email to
verify the invite, doctor profile, public listing, availability, and optional
photo. The script is read-only; all onboarding and migration readiness checks
should report `PASS`, and the data-integrity counts should be zero. Review the
last query's `storage.objects` write policies as well; client roles should not
have a broad policy that lets them upload to the public doctor-avatar bucket.

Never put real patient data or credentials in seed files.
