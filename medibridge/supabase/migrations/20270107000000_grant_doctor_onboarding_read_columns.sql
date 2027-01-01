-- The server-only onboarding client reads only these columns when reusing an
-- existing doctor account. Keep the grant narrow; all writes still use RPCs.
-- Apply after 20270106000000_require_complete_doctor_approval.sql.

grant select (id, role) on table public.profiles to service_role;
grant select (id, avatar_path) on table public.doctors to service_role;
