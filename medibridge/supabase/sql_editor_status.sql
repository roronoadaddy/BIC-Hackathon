-- Paste this whole file in Supabase SQL Editor. Read-only. No user records.
-- This checks schema markers, not migration history or exact function bodies.
-- Run missing migrations in numeric order. Inspect partial results before applying.
with markers(version, file, checks) as (
 values
 ('20270101000000','create_profiles',array[
   to_regclass('public.profiles') is not null,
   to_regprocedure('public.handle_new_user()') is not null,
   exists(select from pg_trigger where tgname='on_auth_user_created' and tgrelid='auth.users'::regclass)]),
 ('20270102000000','workspace_schema',array[
   to_regclass('public.doctors') is not null,
   to_regclass('public.appointments') is not null,
   to_regclass('public.doctor_availability') is not null,
   to_regclass('public.check_ins') is not null,
   to_regprocedure('public.validate_booking()') is not null]),
 ('20270103000000','emergency_requests',array[
   to_regclass('public.emergency_requests') is not null,
   to_regprocedure('public.advance_emergency_request_stage()') is not null]),
 ('20270103001000','doctor_approval',array[
   exists(select from information_schema.columns where table_schema='public' and table_name='doctors' and column_name='approved'),
   to_regprocedure('public.is_admin()') is not null]),
 ('20270104000000','admin_patient_privacy_public_doctors',array[
   to_regprocedure('public.doctor_patient_names()') is not null,
   to_regprocedure('public.public_doctor_directory()') is not null,
   to_regprocedure('public.is_public_doctor(uuid)') is not null]),
 ('20270105000000','admin_doctor_invites_and_avatars',array[
   to_regprocedure('public.admin_find_auth_user_id(text)') is not null,
   exists(select from storage.buckets where id='doctor-avatars' and public),
   exists(select from information_schema.columns where table_schema='public' and table_name='doctors' and column_name='avatar_path')]),
 ('20270106000000','require_complete_doctor_approval',array[
   coalesce(pg_get_functiondef(to_regprocedure('public.set_doctor_approval(uuid,boolean)')) ilike '%qualifications%',false)]),
 ('20270107000000','grant_doctor_onboarding_read_columns',array[
   exists(select from information_schema.column_privileges where grantee='service_role' and table_schema='public' and table_name='doctors' and column_name='avatar_path' and privilege_type='SELECT'),
   exists(select from information_schema.column_privileges where grantee='service_role' and table_schema='public' and table_name='profiles' and column_name='role' and privilege_type='SELECT')]),
 ('20270108000000','doctor_self_service_avatar',array[
   exists(select from information_schema.column_privileges where grantee='service_role' and table_schema='public' and table_name='doctors' and column_name='avatar_path' and privilege_type='UPDATE')]),
 ('20270108001000','recovery_booking',array[
   to_regclass('public.appointment_intakes') is not null,
   to_regprocedure('public.booking_context()') is not null,
   to_regprocedure('public.doctor_visit_details(uuid)') is not null,
   to_regprocedure('public.open_visit_slots(text[],uuid,boolean)') is not null,
   to_regprocedure('public.submit_visit(uuid,uuid,timestamptz,jsonb,boolean)') is not null,
   to_regclass('public.check_ins_latest_visit_idx') is not null]),
 ('20270109000000','private_account_settings',array[
   to_regclass('public.account_settings') is not null,
   exists(select from pg_class where oid=to_regclass('public.account_settings') and relrowsecurity),
   exists(select from pg_policies where schemaname='public' and tablename='account_settings' and policyname='Own account settings'),
   (select count(*)=4 from information_schema.columns where table_schema='public' and table_name='account_settings' and column_name in ('user_id','preferences','photo','details'))]),
 ('20270111000000','protect_reviews_and_visit_status',array[
   exists(select from pg_policies where schemaname='public' and tablename='check_ins' and policyname='Only pending reviews on patient submissions'),
   exists(select from pg_policies where schemaname='public' and tablename='check_ins' and policyname='Keep reviewed submissions intact'),
   exists(select from pg_policies where schemaname='public' and tablename='appointments' and policyname='Only future visit decisions')])
)
select version || '_' || file || '.sql' as migration,
  case when true = all(checks) then 'PRESENT'
       when false = all(checks) then 'MISSING MARKERS'
       else 'PARTIAL - REVIEW' end as status,
  cardinality(array_positions(checks,true)) as found, cardinality(checks) as expected
from markers order by version;
