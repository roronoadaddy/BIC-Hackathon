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
`supabase/migrations/`. The initial profile migration creates a user-owned
`profiles` table, row-level security policies, and a trigger that adds a profile
when an auth user is created.

Apply `migrations/20270101000000_create_profiles.sql` in the Supabase SQL Editor,
or link the Supabase CLI to the project and run `supabase db push`. Do not apply
the same migration twice in the SQL Editor. Put optional development fixtures
in `seed.sql`; never put real patient data or credentials in seed files.
