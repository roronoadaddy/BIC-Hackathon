-- Ambulance directory for the patient emergency page.
--
-- A public service directory: no patient data, so every signed-in user may read
-- it, and the app never invents an entry. Rows are added by SQL (see seed.sql),
-- the same way doctors are.
--
-- Run once, in the Supabase SQL Editor, after 20270108000000.

begin;

create table public.ambulances (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  area text not null check (length(btrim(area)) between 1 and 120),
  phone text not null check (phone ~ '^[0-9()+ -]{5,20}$'),
  -- A saved base position, not live tracking, and optional: a row without
  -- coordinates is still listed, it just has no marker and no distance.
  base_latitude double precision check (base_latitude between -90 and 90),
  base_longitude double precision check (base_longitude between -180 and 180),
  available boolean not null default true,
  created_at timestamptz not null default now(),
  unique (name, area),
  check ((base_latitude is null) = (base_longitude is null))
);

create index ambulances_area_idx on public.ambulances (available, area);

alter table public.ambulances enable row level security;

create policy "Signed in users can read the ambulance directory"
  on public.ambulances
  for select
  to authenticated
  using (true);

-- Read only from the app: the list is maintained in SQL, like the doctor
-- directory.
revoke insert, update, delete on table public.ambulances from anon, authenticated;
grant select on table public.ambulances to authenticated;

commit;
