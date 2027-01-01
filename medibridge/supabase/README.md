# Supabase setup

## Authentication

1. Create or select the Supabase project and set `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. The server and browser
   clients also accept `NEXT_PUBLIC_SUPABASE_ANON_KEY` for older projects.
2. In **Authentication → URL Configuration**, set the local Site URL to
   `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the
   Redirect URLs. Password recovery also returns through this callback. Add the
   equivalent callback URL for each deployed origin.
3. Keep email/password sign-in enabled under **Authentication → Providers**.
   With email confirmations enabled, users must follow the confirmation link
   before logging in. Password reset emails use the same email provider.
   Configure SMTP for reliable delivery outside development.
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

Row-level security is the security boundary. The policies are the rules: a
patient sees only their own rows, a doctor sees only patients they have an
appointment with (and a patient's check-ins only once that appointment is
Confirmed), nobody can change their own role, and a booking must be a future
time in one of the four slots on a day the doctor actually works.

## Test accounts and fixtures

`seed.sql` holds the fictional fixture data. It does not create auth users — no
SQL file can create a password account cleanly:

1. Register one patient and two doctors in the app (or in Supabase →
   Authentication). Every signup is a patient.
2. Put those three email addresses in the `emails` block at the top of
   `seed.sql` and run the file.
3. It promotes the two doctors (role, directory entry, availability), adds a
   week of check-ins for the patient, one confirmed appointment with doctor 1
   and one pending request with doctor 2.

After registering dedicated test accounts, promote the administrator and
emergency-staff profiles in the SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where lower(email) = lower('admin@example.com')
);

update public.profiles
set role = 'emergency'
where id = (
  select id from auth.users where lower(email) = lower('emergency@example.com')
);
```

Replace each example email with the account you registered. Every new signup is
still a patient; only a trusted SQL Editor operator can promote an account.

`checks.sql` currently tests the profile, appointment and check-in policies. It
does not yet cover emergency-request or doctor-approval policies. Paste it into
the SQL Editor and read the notices: each included rule prints PASS, and it
rolls its test changes back at the end. It impersonates users the same way
PostgREST does, so it exercises the actual policies.

Never put real patient data or credentials in seed files.
