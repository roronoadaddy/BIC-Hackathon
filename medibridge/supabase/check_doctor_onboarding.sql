-- Read-only verification for doctor onboarding and avatar updates.
-- Run after applying 20270108000000_doctor_self_service_avatar.sql.
-- Replace the email in the final query with the doctor test account you created.
-- This file does not create, update, or delete database rows.
-- If account_exists is false, the email did not match a row in auth.users.

with function_oids as (
  select
    to_regprocedure('public.admin_find_auth_user_id(text)') as lookup_fn,
    to_regprocedure(
      'public.admin_create_invited_doctor(uuid,boolean,text,text,text,text,smallint,text,text,text,smallint[],boolean,boolean,text)'
    ) as create_fn,
    to_regprocedure('public.set_doctor_approval(uuid,boolean)') as approval_fn,
    to_regprocedure('public.public_doctor_directory()') as directory_fn
),
checks as (
  select
    'Doctor lookup RPC exists' as check_name,
    lookup_fn is not null as passed,
    coalesce(lookup_fn::text, 'missing') as details
  from function_oids

  union all

  select
    'Doctor creation RPC exists',
    create_fn is not null,
    coalesce(create_fn::text, 'missing')
  from function_oids

  union all

  select
    'Service-role RPCs are unavailable to browser roles',
    lookup_fn is not null
      and create_fn is not null
      and coalesce(has_function_privilege('service_role', lookup_fn, 'EXECUTE'), false)
      and coalesce(has_function_privilege('service_role', create_fn, 'EXECUTE'), false)
      and not coalesce(has_function_privilege('anon', lookup_fn, 'EXECUTE'), false)
      and not coalesce(has_function_privilege('authenticated', lookup_fn, 'EXECUTE'), false)
      and not coalesce(has_function_privilege('anon', create_fn, 'EXECUTE'), false)
      and not coalesce(has_function_privilege('authenticated', create_fn, 'EXECUTE'), false),
    'Only service_role should execute the two onboarding RPCs'
  from function_oids

  union all

  select
    'Public doctor directory is readable by visitors',
    directory_fn is not null
      and coalesce(has_function_privilege('anon', directory_fn, 'EXECUTE'), false)
      and coalesce(has_function_privilege('authenticated', directory_fn, 'EXECUTE'), false),
    coalesce(directory_fn::text, 'missing')
  from function_oids

  union all

  select
    'Approval RPC checks professional qualifications',
    approval_fn is not null
      and position('qualifications' in lower(pg_get_functiondef(approval_fn::oid))) > 0,
    coalesce(approval_fn::text, 'missing')
  from function_oids

  union all

  select
    'Patient and doctor tables have RLS enabled',
    coalesce((
      select count(*) = 2 and bool_and(c.relrowsecurity)
      from pg_class c
      where c.oid in (
        to_regclass('public.profiles'),
        to_regclass('public.doctors')
      )
    ), false),
    'Expected RLS on public.profiles and public.doctors'

  union all

  select
    'Server can verify existing doctor accounts',
    has_column_privilege('service_role', 'public.profiles', 'id', 'SELECT')
      and has_column_privilege('service_role', 'public.profiles', 'role', 'SELECT')
      and has_column_privilege('service_role', 'public.doctors', 'id', 'SELECT')
      and has_column_privilege('service_role', 'public.doctors', 'avatar_path', 'SELECT'),
    'Expected service_role SELECT on profiles(id, role) and doctors(id, avatar_path)'

  union all

  select
    'Server can update doctor profile photos',
    has_column_privilege('service_role', 'public.doctors', 'avatar_path', 'UPDATE')
      and not has_column_privilege('service_role', 'public.doctors', 'approved', 'UPDATE')
      and not has_column_privilege('service_role', 'public.doctors', 'accepting', 'UPDATE'),
    'Expected service_role UPDATE on avatar_path only; approval and availability stay protected'

  union all

  select
    'Browser roles cannot write doctor directory rows',
    not has_table_privilege('anon', 'public.doctors', 'INSERT')
      and not has_table_privilege('anon', 'public.doctors', 'UPDATE')
      and not has_table_privilege('anon', 'public.doctors', 'DELETE')
      and not has_table_privilege('authenticated', 'public.doctors', 'INSERT')
      and not has_table_privilege('authenticated', 'public.doctors', 'UPDATE')
      and not has_table_privilege('authenticated', 'public.doctors', 'DELETE'),
    'Doctor directory writes must use server-authorized routes'

  union all

  select
    'Doctor profile columns are installed',
    (
      select count(*) = 3
      from information_schema.columns c
      where c.table_schema = 'public'
        and c.table_name = 'doctors'
        and c.column_name in ('qualifications', 'bio', 'avatar_path')
    ),
    'Expected qualifications, bio, and avatar_path'

  union all

  select
    'Public doctor avatar bucket is configured',
    exists (
      select 1
      from storage.buckets b
      where b.id = 'doctor-avatars'
        and b.public
        and b.file_size_limit = 5242880
        and b.allowed_mime_types @> array['image/jpeg', 'image/png', 'image/webp']::text[]
    ),
    'Expected public bucket, 5 MiB limit, JPEG/PNG/WebP only'
)
select
  case when passed then 'PASS' else 'FAIL' end as result,
  check_name,
  details
from checks
order by check_name;

-- Aggregate data-integrity counts; these should all be zero.
select
  (
    select count(*)
    from public.profiles p
    left join public.doctors d on d.id = p.id
    where p.role = 'doctor' and d.id is null
  ) as doctor_profiles_missing_directory_rows,
  (
    select count(*)
    from public.doctors d
    left join public.profiles p on p.id = d.id
    where p.role is distinct from 'doctor'
  ) as directory_rows_with_non_doctor_profiles,
  (
    select count(*)
    from public.doctors d
    join public.profiles p on p.id = d.id
    where d.approved
      and (
        nullif(btrim(p.city), '') is null
        or nullif(btrim(d.specialty), '') is null
        or nullif(btrim(d.place), '') is null
        or nullif(btrim(d.qualifications), '') is null
      )
  ) as published_profiles_missing_required_details;

-- This confirms the account invite and profile setup for one doctor.
-- It reports booleans/counts only; it does not output the email or account ID.
with selected_account as (
  select u.id, u.email_confirmed_at
  from auth.users u
  where lower(u.email) = lower('doctor@example.com')
  limit 1
),
selected_doctor as (
  select a.id, a.email_confirmed_at, p.role, d.approved, d.avatar_path
  from selected_account a
  left join public.profiles p on p.id = a.id
  left join public.doctors d on d.id = a.id
)
select
  exists (select 1 from selected_account) as account_exists,
  coalesce((select role = 'doctor' from selected_doctor), false) as profile_role_is_doctor,
  coalesce((select approved from selected_doctor), false) as profile_is_approved,
  coalesce((select email_confirmed_at is not null from selected_doctor), false)
    as invitation_accepted,
  exists (
    select 1
    from selected_doctor d
    join public.public_doctor_directory() directory on directory.id = d.id
  ) as visible_in_public_directory,
  coalesce((
    select count(*)
    from selected_doctor d
    join public.doctor_availability a on a.doctor_id = d.id
  ), 0) as availability_days,
  exists (
    select 1
    from selected_doctor d
    join storage.objects o
      on o.bucket_id = 'doctor-avatars'
     and o.name = d.avatar_path
    where d.avatar_path is not null
  ) as uploaded_photo_exists;

-- Review these policies: the server route uses service_role for uploads, so
-- anon/authenticated should not have a broad write policy for doctor avatars.
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and cmd in ('INSERT', 'UPDATE', 'ALL')
order by policyname;
