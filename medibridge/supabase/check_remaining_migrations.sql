-- Read-only check for migrations after the workspace schema.
-- Run before applying the emergency or admin/privacy migrations.

select
  to_regclass('public.emergency_requests') as emergency_requests,
  (
    select c.relrowsecurity
    from pg_class c
    where c.oid = to_regclass('public.emergency_requests')
  ) as emergency_requests_rls_enabled,
  coalesce((
    select jsonb_agg(p.policyname order by p.policyname)
    from pg_policies p
    where p.schemaname = 'public'
      and p.tablename = 'emergency_requests'
  ), '[]'::jsonb) as emergency_request_policies,
  (
    select pg_get_constraintdef(c.oid)
    from pg_constraint c
    where c.conrelid = 'public.profiles'::regclass
      and c.conname = 'profiles_role_check'
  ) as profile_role_constraint,
  to_regprocedure('public.is_admin()') as is_admin_function,
  to_regprocedure('public.is_public_doctor(uuid)') as is_public_doctor_function,
  to_regprocedure('public.public_doctor_directory()') as public_doctor_directory_function,
  to_regprocedure('public.doctor_patient_names()') as doctor_patient_names_function,
  to_regprocedure('public.set_user_role(uuid,text)') as set_user_role_function,
  to_regprocedure('public.admin_find_auth_user_id(text)') as doctor_invite_lookup_function,
  to_regprocedure('public.admin_create_invited_doctor(uuid,boolean,text,text,text,text,smallint,text,text,text,smallint[],boolean,boolean,text)')
    as admin_doctor_setup_function,
  (
    to_regprocedure('public.set_doctor_approval(uuid,boolean)') is not null
    and position(
      'qualifications' in lower(pg_get_functiondef(
        to_regprocedure('public.set_doctor_approval(uuid,boolean)')::oid
      ))
    ) > 0
  ) as doctor_approval_requires_qualifications,
  (
    has_column_privilege('service_role', 'public.profiles', 'id', 'SELECT')
    and has_column_privilege('service_role', 'public.profiles', 'role', 'SELECT')
    and has_column_privilege('service_role', 'public.doctors', 'id', 'SELECT')
    and has_column_privilege('service_role', 'public.doctors', 'avatar_path', 'SELECT')
  ) as doctor_onboarding_read_grants_ready,
  exists (
    select 1 from storage.buckets b where b.id = 'doctor-avatars' and b.public
  ) as doctor_avatar_bucket_ready,
  (
    select count(*) = 3
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'doctors'
      and c.column_name in ('qualifications', 'bio', 'avatar_path')
  ) as doctor_profile_fields_ready,
  coalesce((
    select jsonb_agg(p.policyname order by p.policyname)
    from pg_policies p
    where p.schemaname = 'public'
      and p.tablename = 'profiles'
  ), '[]'::jsonb) as profile_policies,
  coalesce((
    select jsonb_agg(p.policyname order by p.policyname)
    from pg_policies p
    where p.schemaname = 'public'
      and p.tablename = 'doctors'
  ), '[]'::jsonb) as doctor_policies;

-- 20270108000000, 20270108001000 and 20270109000000 respectively.
select
  case when exists (select from information_schema.columns where table_schema='public'
    and table_name='doctors' and column_name='avatar_path')
    then has_column_privilege('service_role', 'public.doctors', 'avatar_path', 'UPDATE')
    else false end as doctor_photo_update,
  to_regclass('public.appointment_intakes') as visit_intakes,
  to_regprocedure('public.booking_context()') as booking_context,
  to_regprocedure('public.submit_visit(uuid,uuid,timestamptz,jsonb,boolean)') as visit_submission,
  exists (select from information_schema.columns where table_schema='public'
    and table_name='check_ins' and column_name='ai_review') as recovery_review,
  exists (select from pg_class where oid=to_regclass('public.account_settings')
    and relrowsecurity) as settings_rls,
  exists (select from pg_policies where schemaname='public' and tablename='account_settings'
    and policyname='Own account settings') as settings_owner_policy;
