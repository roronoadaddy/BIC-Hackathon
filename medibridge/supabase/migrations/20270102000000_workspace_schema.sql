-- MediBridge workspace schema: doctors, availability, appointments and recovery
-- check-ins, plus the profile fields and policies they need.
--
-- Extends the profiles table from 20270101000000_create_profiles.sql and drops
-- nothing: existing profiles keep their id, full_name and created_at, and take
-- the new role default ('patient').
--
-- Run this once, in the Supabase SQL Editor, or with `supabase db push`.

-- ---------------------------------------------------------------------------
-- 1. profiles: role and city
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists role text not null default 'patient',
  add column if not exists city text;

alter table public.profiles
  add constraint profiles_role_check check (role in ('patient', 'doctor', 'admin'));

-- Every existing auth user gets a profile. All of them start as patients; a
-- doctor is promoted by hand (see supabase/seed.sql).
insert into public.profiles (id, full_name)
select users.id, nullif(btrim(users.raw_user_meta_data ->> 'full_name'), '')
from auth.users
on conflict (id) do nothing;

-- A signup is always a patient. The role in signup metadata is never read, so
-- no one can register themselves as a doctor or an admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''))
  on conflict (id) do nothing;

  return new;
end;
$$;

-- A person may edit their own name and city and nothing else. The role column
-- is not granted to any client role, so even a crafted request is refused by
-- the database (RLS cannot restrict columns; grants can).
revoke insert, update, delete on table public.profiles from anon, authenticated;
grant update (full_name, city) on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2. helper: is this patient one of mine?
-- ---------------------------------------------------------------------------

-- The doctor is always the logged-in user (auth.uid()), never an id passed in,
-- so the function cannot be used to look at another doctor's patients. It reads
-- appointments with definer rights, which keeps the policies below from having
-- to read appointments through appointments' own policies.
create function public.is_my_patient(patient uuid, only_confirmed boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.appointments a
    where a.patient_id = patient
      and a.doctor_id = (select auth.uid())
      and (not only_confirmed or a.status = 'Confirmed')
  );
$$;

revoke all on function public.is_my_patient(uuid, boolean) from public, anon;
grant execute on function public.is_my_patient(uuid, boolean) to authenticated;

-- A doctor needs the name of everyone who asked them for an appointment,
-- including a request that is still Pending, so this is deliberately not
-- limited to confirmed appointments. Check-ins are (see below).
create policy "Signed in users can view doctor profiles"
  on public.profiles
  for select
  to authenticated
  using (role = 'doctor');

create policy "Doctors can view their own patients"
  on public.profiles
  for select
  to authenticated
  using (public.is_my_patient(id));

-- ---------------------------------------------------------------------------
-- 3. doctors: the directory entry
-- ---------------------------------------------------------------------------

create table public.doctors (
  id uuid primary key references public.profiles (id) on delete cascade,
  specialty text not null,
  place text not null,
  years smallint not null default 0 check (years >= 0),
  keywords text not null default '',
  accepting boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.doctors enable row level security;

-- No insert policy and no insert grant: a doctor row exists only because
-- somebody ran SQL. A patient therefore cannot make themselves a doctor.
create policy "Doctor directory is readable by signed in users"
  on public.doctors
  for select
  to authenticated
  using (true);

create policy "Doctors can edit their own directory entry"
  on public.doctors
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke insert, update, delete on table public.doctors from anon, authenticated;
grant select on table public.doctors to authenticated;
-- Only the switch the doctor Profile screen edits; the rest is set in SQL.
grant update (accepting) on table public.doctors to authenticated;

-- ---------------------------------------------------------------------------
-- 4. doctor_availability: which weekdays a doctor takes appointments
-- ---------------------------------------------------------------------------

create table public.doctor_availability (
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  primary key (doctor_id, weekday)
);

alter table public.doctor_availability enable row level security;

create policy "Availability is readable by signed in users"
  on public.doctor_availability
  for select
  to authenticated
  using (true);

create policy "Doctors can add their own availability"
  on public.doctor_availability
  for insert
  to authenticated
  with check (doctor_id = (select auth.uid()));

create policy "Doctors can remove their own availability"
  on public.doctor_availability
  for delete
  to authenticated
  using (doctor_id = (select auth.uid()));

revoke insert, update, delete on table public.doctor_availability from anon, authenticated;
grant select, insert, delete on table public.doctor_availability to authenticated;

-- ---------------------------------------------------------------------------
-- 5. appointments
-- ---------------------------------------------------------------------------

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  starts_at timestamptz not null,
  status text not null default 'Pending'
    check (status in ('Pending', 'Confirmed', 'Declined', 'Cancelled')),
  created_at timestamptz not null default now()
);

-- One doctor cannot be booked twice for the same time. A declined or cancelled
-- appointment drops out of the index, which frees the slot again.
create unique index appointments_no_double_booking
  on public.appointments (doctor_id, starts_at)
  where status in ('Pending', 'Confirmed');

create index appointments_patient_idx
  on public.appointments (patient_id, starts_at desc);

create index appointments_doctor_idx
  on public.appointments (doctor_id, starts_at);

alter table public.appointments enable row level security;

create policy "Patients can view their own appointments"
  on public.appointments
  for select
  to authenticated
  using (patient_id = (select auth.uid()));

create policy "Doctors can view their own appointments"
  on public.appointments
  for select
  to authenticated
  using (doctor_id = (select auth.uid()));

-- A patient may ask for an appointment, only for themselves, and only as a
-- request. Nothing can be created already confirmed.
create policy "Patients can request an appointment"
  on public.appointments
  for insert
  to authenticated
  with check (patient_id = (select auth.uid()) and status = 'Pending');

-- The two update policies together are the whole state machine:
--   a patient: Pending -> Cancelled, Confirmed -> Cancelled, nothing else;
--   a doctor:  Pending -> Confirmed, Pending -> Declined, nothing else.
-- USING describes the row as it is now, WITH CHECK the row as it would become,
-- and no policy lets either side move any other column.
create policy "Patients can cancel their own appointment"
  on public.appointments
  for update
  to authenticated
  using (patient_id = (select auth.uid()) and status in ('Pending', 'Confirmed'))
  with check (patient_id = (select auth.uid()) and status = 'Cancelled');

create policy "Doctors can answer their own appointment requests"
  on public.appointments
  for update
  to authenticated
  using (doctor_id = (select auth.uid()) and status = 'Pending')
  with check (doctor_id = (select auth.uid()) and status in ('Confirmed', 'Declined'));

revoke insert, update, delete on table public.appointments from anon, authenticated;
grant select, insert on table public.appointments to authenticated;
-- Only the status column, never patient_id, doctor_id or starts_at.
grant update (status) on table public.appointments to authenticated;

-- Every booking must be a real offer: in the future, inside one of the four
-- slots, on a day the doctor works, from a doctor who is accepting patients.
create function public.validate_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  local_start timestamp;
  slot text;
begin
  local_start := new.starts_at at time zone 'Asia/Kathmandu';

  if local_start <= (now() at time zone 'Asia/Kathmandu') then
    raise exception 'That appointment time has already passed.'
      using errcode = 'check_violation';
  end if;

  slot := to_char(local_start, 'HH24:MI');

  if slot not in ('09:00', '10:30', '14:00', '15:30') then
    raise exception 'Appointments are offered at 9:00 AM, 10:30 AM, 2:00 PM and 3:30 PM (Nepal time).'
      using errcode = 'check_violation';
  end if;

  if not exists (
    select 1 from public.doctors d
    where d.id = new.doctor_id and d.accepting
  ) then
    raise exception 'This doctor is not accepting new appointments.'
      using errcode = 'check_violation';
  end if;

  if not exists (
    select 1 from public.doctor_availability a
    where a.doctor_id = new.doctor_id
      and a.weekday = extract(dow from local_start)::smallint
  ) then
    raise exception 'This doctor does not take appointments on that day.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

-- shortcut: only INSERT is validated. The app cannot change starts_at (column
-- grant, below), so an UPDATE typed into the SQL Editor is the only way past
-- this; upgrade by adding "or update of starts_at" if booking edits ever ship.
create trigger validate_booking
  before insert on public.appointments
  for each row
  execute function public.validate_booking();

-- ---------------------------------------------------------------------------
-- 6. check_ins
-- ---------------------------------------------------------------------------

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  recorded_on date not null default current_date,
  pain smallint not null check (pain between 0 and 10),
  temperature numeric(3,1) not null check (temperature between 30.0 and 45.0),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index check_ins_patient_idx
  on public.check_ins (patient_id, recorded_on desc);

alter table public.check_ins enable row level security;

create policy "Patients can view their own check-ins"
  on public.check_ins
  for select
  to authenticated
  using (patient_id = (select auth.uid()));

-- A doctor sees a patient's recovery only once an appointment between them is
-- Confirmed. A pending request is not enough.
create policy "Doctors can view check-ins of confirmed patients"
  on public.check_ins
  for select
  to authenticated
  using (public.is_my_patient(patient_id, true));

create policy "Patients can add their own check-ins"
  on public.check_ins
  for insert
  to authenticated
  with check (patient_id = (select auth.uid()));

create policy "Patients can edit their own check-ins"
  on public.check_ins
  for update
  to authenticated
  using (patient_id = (select auth.uid()))
  with check (patient_id = (select auth.uid()));

create policy "Patients can delete their own check-ins"
  on public.check_ins
  for delete
  to authenticated
  using (patient_id = (select auth.uid()));

revoke insert, update, delete on table public.check_ins from anon, authenticated;
grant select, insert, update, delete on table public.check_ins to authenticated;
