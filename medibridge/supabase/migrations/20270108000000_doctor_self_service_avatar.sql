-- Allow the authenticated doctor avatar route to update only the public photo
-- path; all other doctor-directory writes remain restricted to server RPCs.
-- Apply after 20270107000000_grant_doctor_onboarding_read_columns.sql.

revoke insert, update, delete on table public.doctors from service_role;
grant update (avatar_path) on table public.doctors to service_role;
