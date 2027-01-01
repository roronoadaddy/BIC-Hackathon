-- Admin-managed doctor onboarding and public doctor profile photos.
-- Apply after 20270104000000_admin_patient_privacy_public_doctors.sql.

alter table public.doctors
  add column if not exists qualifications text not null default '',
  add column if not exists bio text not null default '',
  add column if not exists avatar_path text;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'doctor-avatars',
  'doctor-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Public bucket reads are intentional; uploads are handled only by the
-- admin-authorized server route using the server-only service-role key.

create or replace function public.admin_find_auth_user_id(target_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  where lower(u.email) = lower(btrim(target_email))
  limit 1;
$$;

revoke all on function public.admin_find_auth_user_id(text) from public, anon, authenticated;
grant execute on function public.admin_find_auth_user_id(text) to service_role;

create or replace function public.admin_create_invited_doctor(
  target_user_id uuid,
  doctor_is_invited boolean,
  doctor_name text,
  doctor_city text,
  doctor_specialty text,
  doctor_place text,
  doctor_years smallint,
  doctor_keywords text,
  doctor_qualifications text,
  doctor_bio text,
  doctor_weekdays smallint[],
  doctor_accepting boolean,
  doctor_approved boolean,
  doctor_avatar_path text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_role text;
begin
  if (select auth.role()) is distinct from 'service_role' then
    raise exception 'This operation is restricted to the doctor invitation service.'
      using errcode = 'insufficient_privilege';
  end if;

  if target_user_id is null
     or not exists (select 1 from auth.users u where u.id = target_user_id) then
    raise exception 'The invited account could not be found.'
      using errcode = 'foreign_key_violation';
  end if;

  if nullif(btrim(doctor_name), '') is null
     or nullif(btrim(doctor_city), '') is null
     or nullif(btrim(doctor_specialty), '') is null
     or nullif(btrim(doctor_place), '') is null
     or nullif(btrim(doctor_qualifications), '') is null
     or doctor_years is null
     or doctor_years < 0
     or doctor_years > 80
     or length(coalesce(doctor_keywords, '')) > 300
     or length(coalesce(doctor_bio, '')) > 1500 then
    raise exception 'Complete the required doctor profile fields with valid values.'
      using errcode = 'check_violation';
  end if;

  if doctor_weekdays is null
     or cardinality(doctor_weekdays) = 0
     or exists (
       select 1
       from unnest(doctor_weekdays) as days(weekday)
       where days.weekday < 0 or days.weekday > 6
     ) then
    raise exception 'Select at least one valid availability day.'
      using errcode = 'check_violation';
  end if;

  if doctor_accepting is null or doctor_approved is null then
    raise exception 'Choose valid appointment and approval settings.'
      using errcode = 'check_violation';
  end if;
  if doctor_is_invited is null then
    raise exception 'The account invitation state is required.'
      using errcode = 'check_violation';
  end if;

  if doctor_avatar_path is not null
     and split_part(doctor_avatar_path, '/', 1) <> target_user_id::text then
    raise exception 'The doctor photo path does not match the invited account.'
      using errcode = 'check_violation';
  end if;

  select p.role into existing_role
  from public.profiles p
  where p.id = target_user_id
  for update;

  if existing_role in ('admin', 'emergency')
     or (existing_role = 'patient' and not doctor_is_invited)
     or (existing_role is null and not doctor_is_invited) then
    raise exception 'Use a new doctor account; existing patient, admin or emergency accounts cannot be converted.'
      using errcode = 'check_violation';
  end if;

  insert into public.profiles (id, full_name, role, city)
  values (
    target_user_id,
    btrim(doctor_name),
    'doctor',
    nullif(btrim(doctor_city), '')
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        role = 'doctor',
        city = excluded.city;

  insert into public.doctors (
    id,
    specialty,
    place,
    years,
    keywords,
    accepting,
    approved,
    qualifications,
    bio,
    avatar_path
  )
  values (
    target_user_id,
    btrim(doctor_specialty),
    btrim(doctor_place),
    doctor_years,
    coalesce(btrim(doctor_keywords), ''),
    doctor_accepting,
    doctor_approved,
    btrim(doctor_qualifications),
    coalesce(btrim(doctor_bio), ''),
    doctor_avatar_path
  )
  on conflict (id) do update
    set specialty = excluded.specialty,
        place = excluded.place,
        years = excluded.years,
        keywords = excluded.keywords,
        accepting = excluded.accepting,
        approved = excluded.approved,
        qualifications = excluded.qualifications,
        bio = excluded.bio,
        avatar_path = coalesce(excluded.avatar_path, doctors.avatar_path);

  delete from public.doctor_availability
  where doctor_id = target_user_id;

  insert into public.doctor_availability (doctor_id, weekday)
  select target_user_id, distinct_day
  from (
    select distinct unnest(doctor_weekdays) as distinct_day
  ) selected_days;

  return true;
end;
$$;

revoke all on function public.admin_create_invited_doctor(
  uuid, boolean, text, text, text, text, smallint, text, text, text, smallint[], boolean, boolean, text
) from public, anon, authenticated;
grant execute on function public.admin_create_invited_doctor(
  uuid, boolean, text, text, text, text, smallint, text, text, text, smallint[], boolean, boolean, text
) to service_role;

-- Doctor roles are created through the invitation flow in Admin → Doctors,
-- not by changing an arbitrary user's role in Admin → Users.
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

  if new_role = 'doctor' and previous_role <> 'doctor' then
    raise exception 'Add doctors from the Admin Doctors section.'
      using errcode = 'P0001';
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

  return true;
end;
$$;

revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- PostgreSQL cannot change a table-returning function's result shape in place.
drop function if exists public.public_doctor_directory();

create function public.public_doctor_directory()
returns table (
  id uuid,
  full_name text,
  city text,
  specialty text,
  place text,
  years smallint,
  keywords text,
  accepting boolean,
  weekdays smallint[],
  qualifications text,
  bio text,
  avatar_path text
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
    ),
    d.qualifications,
    d.bio,
    d.avatar_path
  from public.doctors d
  join public.profiles p on p.id = d.id
  left join public.doctor_availability a on a.doctor_id = d.id
  where d.approved
    and p.role = 'doctor'
  group by d.id, p.full_name, p.city, d.specialty, d.place, d.years,
    d.keywords, d.accepting, d.qualifications, d.bio, d.avatar_path
  order by p.full_name;
$$;

revoke all on function public.public_doctor_directory() from public;
grant execute on function public.public_doctor_directory() to anon, authenticated;

revoke select on table public.doctors from public, anon, authenticated;
grant select (id, specialty, place, years, keywords, accepting)
  on table public.doctors to anon;
grant select (
  id, specialty, place, years, keywords, accepting, approved, created_at,
  qualifications, bio, avatar_path
)
  on table public.doctors to authenticated;
