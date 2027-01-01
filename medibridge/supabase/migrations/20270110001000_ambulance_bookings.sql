-- Ambulance fleet fields and one-time bookings for the emergency page.
--
-- Replaces the scripted demo request flow: a booking is a pickup point and a
-- phone number, nothing live. Run once, after 20270109.

begin;

-- Details the admin page edits. Both optional, so existing rows stay valid.
alter table public.ambulances
  add column if not exists driver_name text,
  add column if not exists number_plate text;

-- One row per booking. The pickup point is set once by the patient and is never
-- updated: this is not tracking.
create table public.ambulance_bookings (
  id uuid primary key default gen_random_uuid(),
  -- restrict, not cascade: a vehicle with history is retired by switching it to
  -- Not available, not by deleting the record of where it went.
  ambulance_id uuid not null references public.ambulances (id) on delete restrict,
  patient_id uuid not null references public.profiles (id) on delete cascade,
  pickup_latitude double precision not null check (pickup_latitude between -90 and 90),
  pickup_longitude double precision not null check (pickup_longitude between -180 and 180),
  patient_phone text not null check (patient_phone ~ '^[0-9()+ -]{5,20}$'),
  status text not null default 'Booked' check (status in ('Booked', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

-- One active booking per ambulance: the second insert fails even if two
-- patients tap Book at the same moment. Completing or cancelling leaves the
-- index, which frees the vehicle again.
create unique index ambulance_bookings_active_idx
  on public.ambulance_bookings (ambulance_id)
  where status = 'Booked';

create index ambulance_bookings_patient_idx
  on public.ambulance_bookings (patient_id, created_at desc);

alter table public.ambulance_bookings enable row level security;

-- A patient sees their own booking and nothing else. Admins see every booking.
create policy "Patients can read their own ambulance booking"
  on public.ambulance_bookings
  for select
  to authenticated
  using (patient_id = (select auth.uid()));

create policy "Admins can read all ambulance bookings"
  on public.ambulance_bookings
  for select
  to authenticated
  using (public.is_admin());

create policy "Patients can book an ambulance"
  on public.ambulance_bookings
  for insert
  to authenticated
  with check (patient_id = (select auth.uid()) and status = 'Booked');

-- The only move available: Booked -> Completed or Cancelled, by the patient who
-- owns it. USING describes the row now, WITH CHECK the row after.
create policy "Patients can close their own booking"
  on public.ambulance_bookings
  for update
  to authenticated
  using (patient_id = (select auth.uid()) and status = 'Booked')
  with check (patient_id = (select auth.uid()) and status in ('Completed', 'Cancelled'));

create policy "Admins can close any booking"
  on public.ambulance_bookings
  for update
  to authenticated
  using (public.is_admin() and status = 'Booked')
  with check (public.is_admin() and status in ('Completed', 'Cancelled'));

revoke insert, update, delete on table public.ambulance_bookings from anon, authenticated;
grant select, insert on table public.ambulance_bookings to authenticated;
-- Only the status column: a client cannot move the pickup point, the phone
-- number or the ambulance it belongs to.
grant update (status) on table public.ambulance_bookings to authenticated;

-- closed_at is stamped in the database, not trusted from the request.
create function public.stamp_booking_closed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'Booked' and new.closed_at is null then
    new.closed_at := now();
  end if;

  return new;
end;
$$;

create trigger stamp_booking_closed
  before update on public.ambulance_bookings
  for each row
  execute function public.stamp_booking_closed();

-- The fleet, with a free/busy flag and no patient data at all. A patient cannot
-- read other patients' bookings, so this is the only way to show "Not available"
-- for a vehicle somebody else is using.
create function public.ambulance_directory()
returns table (
  id uuid,
  name text,
  area text,
  phone text,
  base_latitude double precision,
  base_longitude double precision,
  available boolean,
  booked boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    a.id,
    a.name,
    a.area,
    a.phone,
    a.base_latitude,
    a.base_longitude,
    a.available,
    exists (
      select 1 from public.ambulance_bookings b
      where b.ambulance_id = a.id and b.status = 'Booked'
    ) as booked
  from public.ambulances a
  order by a.name;
$$;

revoke all on function public.ambulance_directory() from public, anon;
grant execute on function public.ambulance_directory() to authenticated;

commit;
