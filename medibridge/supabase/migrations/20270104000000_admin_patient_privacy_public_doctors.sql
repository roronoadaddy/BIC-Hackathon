-- Admin role management, private patient records and a public professional
-- doctor directory. Authentication emails remain in auth.users.

update public.doctors d
set approved = false,
    accepting = false
from public.profiles p
where p.id = d.id
  and p.role <> 'doctor';

create or replace function public.is_public_doctor(doctor_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.doctors d
    join public.profiles p on p.id = d.id
    where d.id = doctor_profile_id
      and d.approved
      and p.role = 'doctor'
  );
$$;

revoke all on function public.is_public_doctor(uuid) from public;
grant execute on function public.is_public_doctor(uuid) to anon, authenticated;

create or replace function public.public_doctor_directory()
returns table (
  id uuid,
  full_name text,
  city text,
  specialty text,
  place text,
  years smallint,
  keywords text,
  accepting boolean,
  weekdays smallint[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    d.id,
    p.full_name,
    p.city,
    d.specialty,
    d.place,
    d.years,
    d.keywords,
    d.accepting,
    coalesce(
      array_agg(a.weekday order by a.weekday) filter (where a.weekday is not null),
      array[]::smallint[]
    )
  from public.doctors d
  join public.profiles p on p.id = d.id
  left join public.doctor_availability a on a.doctor_id = d.id
  where d.approved
    and p.role = 'doctor'
  group by d.id, p.full_name, p.city, d.specialty, d.place,
    d.years, d.keywords, d.accepting
  order by p.full_name;
$$;

revoke all on function public.public_doctor_directory() from public;
grant execute on function public.public_doctor_directory() to anon, authenticated;

-- Profiles are visible to their owner and admins. Approved doctor identities
-- are public; care-team access to patient names is exposed through a narrow RPC.
drop policy if exists "Doctors can view their own patients" on public.profiles;
drop policy if exists "Signed in users can view approved doctor profiles" on public.profiles;
drop policy if exists "Public can view approved doctor profiles" on public.profiles;
drop policy if exists "Admins can view all profiles" on public.profiles;

create policy "Public can view approved doctor profiles"
  on public.profiles
  for select
  to anon
  using (public.is_public_doctor(id));

create policy "Signed in users can view approved doctor profiles"
  on public.profiles
  for select
  to authenticated
  using (role = 'doctor' and public.is_public_doctor(id));

create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using ((select public.is_admin()));

revoke select on table public.profiles from public, anon, authenticated;
revoke insert, update, delete on table public.profiles from public, anon, authenticated;
revoke update (full_name, city) on table public.profiles from authenticated;
grant select (id, full_name, city) on table public.profiles to anon;
grant select (id, full_name, role, city, created_at)
  on table public.profiles to authenticated;
grant update (full_name, city) on table public.profiles to authenticated;

drop policy if exists "Approved doctors are readable by signed in users"
  on public.doctors;
drop policy if exists "Doctor directory is readable by signed in users"
  on public.doctors;
drop policy if exists "Public can read approved doctors"
  on public.doctors;
drop policy if exists "Signed in users can read doctor directory"
  on public.doctors;
drop policy if exists "Doctors can edit their own directory entry"
  on public.doctors;

create policy "Public can read approved doctors"
  on public.doctors
  for select
  to anon
  using (public.is_public_doctor(id));

create policy "Signed in users can read doctor directory"
  on public.doctors
  for select
  to authenticated
  using (
    public.is_public_doctor(id)
    or id = (select auth.uid())
    or (select public.is_admin())
  );

revoke select on table public.doctors from public, anon, authenticated;
grant select (id, specialty, place, years, keywords, accepting)
  on table public.doctors to anon;
grant select (id, specialty, place, years, keywords, accepting, approved, created_at)
  on table public.doctors to authenticated;
revoke insert, update, delete on table public.doctors from public, anon, authenticated;
revoke update (accepting) on table public.doctors from authenticated;

-- Availability is professional directory information, but unpublished
-- doctors' schedules remain visible only to their owner and admins.
drop policy if exists "Availability is readable by signed in users"
  on public.doctor_availability;
drop policy if exists "Public can read approved doctor availability"
  on public.doctor_availability;
drop policy if exists "Signed in users can read doctor availability"
  on public.doctor_availability;
drop policy if exists "Doctors can add their own availability"
  on public.doctor_availability;
drop policy if exists "Doctors can remove their own availability"
  on public.doctor_availability;

create policy "Public can read approved doctor availability"
  on public.doctor_availability
  for select
  to anon
  using (public.is_public_doctor(doctor_id));

create policy "Signed in users can read doctor availability"
  on public.doctor_availability
  for select
  to authenticated
  using (
    public.is_public_doctor(doctor_id)
    or doctor_id = (select auth.uid())
    or (select public.is_admin())
  );

create policy "Doctors can add their own availability"
  on public.doctor_availability
  for insert
  to authenticated
  with check (
    doctor_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'doctor'
    )
  );

create policy "Doctors can remove their own availability"
  on public.doctor_availability
  for delete
  to authenticated
  using (
    doctor_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'doctor'
    )
  );

revoke all on table public.doctor_availability from public, anon, authenticated;
grant select on table public.doctor_availability to anon, authenticated;
grant insert, delete on table public.doctor_availability to authenticated;

-- Doctors receive a narrow name-only list for confirmed patients. Patient
-- profile rows themselves remain unavailable to doctors.
create or replace function public.doctor_patient_names()
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name
  from public.profiles p
  where exists (
    select 1 from public.profiles doctor
    where doctor.id = (select auth.uid())
      and doctor.role = 'doctor'
      and exists (
        select 1 from public.doctors d
        where d.id = doctor.id and d.approved
      )
  )
    and exists (
      select 1 from public.appointments a
      where a.patient_id = p.id
        and a.doctor_id = (select auth.uid())
        and a.status = 'Confirmed'
    );
$$;

revoke all on function public.doctor_patient_names() from public, anon;
grant execute on function public.doctor_patient_names() to authenticated;

create or replace function public.is_my_patient(
  patient uuid,
  only_confirmed boolean default false
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.appointments a
    join public.profiles doctor on doctor.id = a.doctor_id
    join public.doctors directory on directory.id = a.doctor_id
    where a.patient_id = patient
      and a.doctor_id = (select auth.uid())
      and doctor.role = 'doctor'
      and directory.approved
      and (not only_confirmed or a.status = 'Confirmed')
  );
$$;

revoke all on function public.is_my_patient(uuid, boolean) from public, anon;
grant execute on function public.is_my_patient(uuid, boolean) to authenticated;

-- Each account has one profile from the signup trigger. Admins can assign any
-- supported role; the last admin cannot be demoted accidentally.
create or replace function public.set_user_role(target_user_id uuid, new_role text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_role text;
  admin_count integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change user roles.'
      using errcode = 'P0001';
  end if;

  if new_role is null
     or new_role not in ('patient', 'doctor', 'admin', 'emergency') then
    raise exception 'Choose a valid user role.'
      using errcode = 'check_violation';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(731004);

  select p.role into previous_role
  from public.profiles p
  where p.id = target_user_id
  for update;

  if not found then
    return false;
  end if;

  if previous_role = 'admin' and new_role <> 'admin' then
    select count(*) into admin_count
    from public.profiles p
    where p.role = 'admin';

    if admin_count <= 1 then
      raise exception 'The last admin cannot be demoted.'
        using errcode = 'P0001';
    end if;
  end if;

  if previous_role = 'doctor' and new_role <> 'doctor' then
    update public.doctors
    set approved = false, accepting = false
    where id = target_user_id;
  end if;

  update public.profiles
  set role = new_role
  where id = target_user_id;

  if new_role = 'doctor' and previous_role <> 'doctor' then
    insert into public.doctors (
      id, specialty, place, years, keywords, accepting, approved
    )
    values (
      target_user_id, 'Not provided', 'Not provided', 0, '', false, false
    )
    on conflict (id) do update
      set accepting = false, approved = false;
  end if;

  return true;
end;
$$;

revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- Doctor-owned professional fields are edited through a role-checked RPC so
-- clients never receive direct write access to approval or directory rows.
create or replace function public.save_doctor_profile(
  profile_name text,
  profile_city text,
  doctor_specialty text,
  doctor_place text,
  doctor_years smallint,
  doctor_keywords text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'doctor'
  ) then
    raise exception 'Only doctors can edit a professional profile.'
      using errcode = 'P0001';
  end if;

  if nullif(btrim(profile_name), '') is null
     or nullif(btrim(doctor_specialty), '') is null
     or nullif(btrim(doctor_place), '') is null
     or doctor_years is null
     or doctor_years < 0 then
    raise exception 'Enter a name, specialty, workplace and valid experience.'
      using errcode = 'check_violation';
  end if;

  update public.doctors
  set specialty = btrim(doctor_specialty),
      place = btrim(doctor_place),
      years = doctor_years,
      keywords = coalesce(btrim(doctor_keywords), ''),
      approved = false
  where id = (select auth.uid());

  if not found then
    raise exception 'The doctor directory profile is missing.'
      using errcode = 'P0001';
  end if;

  update public.profiles
  set full_name = btrim(profile_name),
      city = nullif(btrim(profile_city), '')
  where id = (select auth.uid());

  return true;
end;
$$;

revoke all on function public.save_doctor_profile(text, text, text, text, smallint, text)
  from public, anon;
grant execute on function public.save_doctor_profile(text, text, text, text, smallint, text)
  to authenticated;

create or replace function public.set_doctor_accepting(is_accepting boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'doctor'
  ) then
    raise exception 'Only doctors can change appointment availability.'
      using errcode = 'P0001';
  end if;

  if is_accepting is null then
    raise exception 'Choose whether you are accepting appointments.'
      using errcode = 'check_violation';
  end if;

  update public.doctors
  set accepting = is_accepting
  where id = (select auth.uid());

  return found;
end;
$$;

revoke all on function public.set_doctor_accepting(boolean) from public, anon;
grant execute on function public.set_doctor_accepting(boolean) to authenticated;

create or replace function public.set_doctor_approval(doctor_id uuid, is_approved boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change doctor approval.'
      using errcode = 'P0001';
  end if;

  if is_approved is null then
    raise exception 'Choose a valid doctor approval state.'
      using errcode = 'check_violation';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = doctor_id and p.role = 'doctor'
  ) then
    return false;
  end if;

  if is_approved and exists (
    select 1 from public.doctors d
    where d.id = doctor_id
      and (
        lower(btrim(d.specialty)) in ('', 'not provided')
        or lower(btrim(d.place)) in ('', 'not provided')
      )
  ) then
    raise exception 'Complete the doctor profile before approving it.'
      using errcode = 'P0001';
  end if;

  update public.doctors d
  set approved = is_approved
  where d.id = doctor_id;

  return found;
end;
$$;

revoke all on function public.set_doctor_approval(uuid, boolean) from public, anon;
grant execute on function public.set_doctor_approval(uuid, boolean) to authenticated;

-- Patients and admins can read patient history. Doctors retain appointment
-- workflow access, but patient names and check-ins require a confirmed visit.
drop policy if exists "Patients can view their own appointments"
  on public.appointments;
drop policy if exists "Doctors can view their own appointments"
  on public.appointments;
drop policy if exists "Admins can view patient appointments"
  on public.appointments;
drop policy if exists "Patients can request an appointment"
  on public.appointments;
drop policy if exists "Patients can cancel their own appointment"
  on public.appointments;
drop policy if exists "Doctors can answer their own appointment requests"
  on public.appointments;

create policy "Patients can view their own appointments"
  on public.appointments
  for select
  to authenticated
  using (
    patient_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  );

create policy "Doctors can view their own appointments"
  on public.appointments
  for select
  to authenticated
  using (
    doctor_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'doctor'
    )
  );

create policy "Admins can view patient appointments"
  on public.appointments
  for select
  to authenticated
  using ((select public.is_admin()));

create policy "Patients can request an appointment"
  on public.appointments
  for insert
  to authenticated
  with check (
    patient_id = (select auth.uid())
    and status = 'Pending'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  );

create policy "Patients can cancel their own appointment"
  on public.appointments
  for update
  to authenticated
  using (
    patient_id = (select auth.uid())
    and status in ('Pending', 'Confirmed')
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  )
  with check (
    patient_id = (select auth.uid())
    and status = 'Cancelled'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  );

create policy "Doctors can answer their own appointment requests"
  on public.appointments
  for update
  to authenticated
  using (
    doctor_id = (select auth.uid())
    and status = 'Pending'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'doctor'
    )
  )
  with check (
    doctor_id = (select auth.uid())
    and status in ('Confirmed', 'Declined')
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'doctor'
    )
  );

revoke all on table public.appointments from public, anon, authenticated;
grant select, insert on table public.appointments to authenticated;
grant update (status) on table public.appointments to authenticated;

drop policy if exists "Patients can view their own check-ins"
  on public.check_ins;
drop policy if exists "Admins can view patient check-ins"
  on public.check_ins;
drop policy if exists "Patients can add their own check-ins"
  on public.check_ins;
drop policy if exists "Patients can edit their own check-ins"
  on public.check_ins;
drop policy if exists "Patients can delete their own check-ins"
  on public.check_ins;

create policy "Patients can view their own check-ins"
  on public.check_ins
  for select
  to authenticated
  using (
    patient_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  );

create policy "Admins can view patient check-ins"
  on public.check_ins
  for select
  to authenticated
  using ((select public.is_admin()));

create policy "Patients can add their own check-ins"
  on public.check_ins
  for insert
  to authenticated
  with check (
    patient_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  );

create policy "Patients can edit their own check-ins"
  on public.check_ins
  for update
  to authenticated
  using (
    patient_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  )
  with check (
    patient_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  );

create policy "Patients can delete their own check-ins"
  on public.check_ins
  for delete
  to authenticated
  using (
    patient_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'patient'
    )
  );

revoke all on table public.check_ins from public, anon;
grant select, insert, update, delete on table public.check_ins to authenticated;

create or replace function public.validate_booking()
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
    select 1
    from public.doctors d
    where d.id = new.doctor_id
      and d.accepting
      and public.is_public_doctor(d.id)
  ) then
    raise exception 'This doctor is not approved or is not accepting new appointments.'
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
