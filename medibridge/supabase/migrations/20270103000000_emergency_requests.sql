-- Persist fictional emergency requests for patients and the shared dispatch queue.
-- This does not connect to emergency services or dispatch an ambulance.

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('patient', 'doctor', 'admin', 'emergency'));

create table public.emergency_requests (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  location text not null check (length(btrim(location)) > 0),
  stage smallint not null default 0 check (stage between 0 and 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index emergency_requests_patient_created_idx
  on public.emergency_requests (patient_id, created_at desc);

alter table public.emergency_requests enable row level security;

create policy "Patients can read their own emergency requests"
  on public.emergency_requests
  for select
  to authenticated
  using (
    patient_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'patient'
    )
  );

create policy "Patients can create their own emergency requests"
  on public.emergency_requests
  for insert
  to authenticated
  with check (
    patient_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'patient'
    )
  );

create policy "Emergency staff can read the shared request queue"
  on public.emergency_requests
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'emergency'
    )
  );

create policy "Emergency staff can advance requests"
  on public.emergency_requests
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'emergency'
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'emergency'
    )
  );

revoke all on table public.emergency_requests from anon, authenticated;
grant select, insert on table public.emergency_requests to authenticated;
grant update (stage) on table public.emergency_requests to authenticated;

create function public.advance_emergency_request_stage()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.stage <> old.stage + 1 then
    raise exception 'Emergency requests can only advance one stage at a time.'
      using errcode = 'check_violation';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.advance_emergency_request_stage() from public, anon;

create trigger advance_emergency_request_stage
  before update on public.emergency_requests
  for each row
  execute function public.advance_emergency_request_stage();
