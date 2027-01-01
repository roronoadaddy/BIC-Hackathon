-- MediBridge security checks: the rules you cannot see by clicking around.
--
-- HOW TO RUN
--   1. Register the accounts first (1 patient, 2 doctors) and run seed.sql.
--   2. Put the same three emails in the block below.
--   3. Paste this whole file into the Supabase SQL Editor and run it.
--   4. Read the messages: every line should say PASS. A FAIL line names the rule
--      that is broken.
--
-- The file runs in one transaction and ends with `rollback`, so it changes
-- nothing: the appointments it books, cancels and confirms are discarded.
--
-- It impersonates users the way PostgREST does — `set local role authenticated`
-- plus a `request.jwt.claims` value — so it exercises the real policies rather
-- than a copy of them. If the editor refuses the role switch, run
-- `grant authenticated to postgres;` once, or test through the app instead.

begin;

select set_config(
  'medibridge.patient',
  (select id::text from auth.users where lower(email) = lower('patient@example.com')),
  true
);
select set_config(
  'medibridge.doctor1',
  (select id::text from auth.users where lower(email) = lower('doctor1@example.com')),
  true
);
select set_config(
  'medibridge.doctor2',
  (select id::text from auth.users where lower(email) = lower('doctor2@example.com')),
  true
);

do $$
begin
  if current_setting('medibridge.patient', true) is null
     or current_setting('medibridge.doctor1', true) is null
     or current_setting('medibridge.doctor2', true) is null then
    raise exception 'No such account: fix the three emails at the top of this file, then run it again.';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Anonymous visitors read nothing
-- ---------------------------------------------------------------------------

reset role;
set local role anon;

do $$
declare
  n int;
begin
  begin
    select count(*) into n from public.profiles;
  exception
    when insufficient_privilege then
      raise notice 'PASS  anonymous reads are refused outright';
      return;
  end;

  if n = 0 then
    raise notice 'PASS  anonymous reads see no profiles';
  else
    raise warning 'FAIL  anonymous reads saw % profiles', n;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. The patient
-- ---------------------------------------------------------------------------

reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('medibridge.patient'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

-- Own profile plus the doctor directory, and no other patient.
do $$
declare
  mine int;
  doctors int;
  other_patients int;
begin
  select count(*) into mine from public.profiles
   where id = current_setting('medibridge.patient')::uuid;
  select count(*) into doctors from public.profiles where role = 'doctor';
  select count(*) into other_patients from public.profiles
   where role = 'patient' and id <> current_setting('medibridge.patient')::uuid;

  if mine = 1 and doctors >= 2 and other_patients = 0 then
    raise notice 'PASS  patient reads their own profile and % doctor profiles, no other patient', doctors;
  else
    raise warning 'FAIL  patient profile visibility: mine=%, doctors=%, other patients=%', mine, doctors, other_patients;
  end if;
end $$;

-- Own appointments only.
do $$
declare
  mine int;
  foreign_rows int;
begin
  select count(*) into mine from public.appointments
   where patient_id = current_setting('medibridge.patient')::uuid;
  select count(*) into foreign_rows from public.appointments
   where patient_id <> current_setting('medibridge.patient')::uuid;

  if mine >= 2 and foreign_rows = 0 then
    raise notice 'PASS  patient reads % own appointments and no other patient''s', mine;
  else
    raise warning 'FAIL  patient appointment visibility: mine=%, foreign=%', mine, foreign_rows;
  end if;
end $$;

-- Cannot promote themselves by editing their own row.
do $$
begin
  update public.profiles set role = 'doctor'
   where id = current_setting('medibridge.patient')::uuid;
  raise warning 'FAIL  patient changed their own role';
exception
  when insufficient_privilege then
    raise notice 'PASS  patient cannot change their own role';
  when others then
    raise warning 'FAIL  role update gave an unexpected error: %', sqlerrm;
end $$;

-- Cannot change who an appointment belongs to, or when it is.
do $$
declare
  target uuid;
begin
  select id into target from public.appointments
   where patient_id = current_setting('medibridge.patient')::uuid
   order by starts_at limit 1;

  update public.appointments
     set starts_at = starts_at + interval '7 days',
         doctor_id = current_setting('medibridge.doctor2')::uuid
   where id = target;
  raise warning 'FAIL  patient changed the doctor or time of their own appointment';
exception
  when insufficient_privilege then
    raise notice 'PASS  patient cannot change doctor_id or starts_at';
  when others then
    raise warning 'FAIL  appointment column update gave an unexpected error: %', sqlerrm;
end $$;

-- Cannot confirm their own request: only the doctor decides that.
do $$
declare
  target uuid;
begin
  select id into target from public.appointments
   where patient_id = current_setting('medibridge.patient')::uuid and status = 'Pending'
   order by starts_at limit 1;

  update public.appointments set status = 'Confirmed' where id = target;
  raise warning 'FAIL  patient confirmed their own appointment';
exception
  when insufficient_privilege then
    raise notice 'PASS  patient cannot confirm their own appointment';
  when others then
    raise warning 'FAIL  confirm attempt gave an unexpected error: %', sqlerrm;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Doctor 1, who has a confirmed appointment with the patient
-- ---------------------------------------------------------------------------

reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('medibridge.doctor1'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  patient_name text;
  check_ins int;
  foreign_rows int;
begin
  select count(*) into check_ins from public.check_ins
   where patient_id = current_setting('medibridge.patient')::uuid;
  select count(*) into foreign_rows from public.appointments
   where doctor_id = current_setting('medibridge.doctor2')::uuid;
  select full_name into patient_name from public.profiles
   where id = current_setting('medibridge.patient')::uuid;

  if check_ins > 0 and foreign_rows = 0 then
    raise notice 'PASS  doctor 1 reads % check-ins of % and no other doctor''s appointments',
      check_ins, coalesce(patient_name, '(unnamed patient)');
  else
    raise warning 'FAIL  doctor 1: check-ins=%, foreign appointments=%', check_ins, foreign_rows;
  end if;
end $$;

do $$
begin
  if public.is_my_patient(current_setting('medibridge.patient')::uuid, true) then
    raise notice 'PASS  is_my_patient reports the confirmed patient for doctor 1';
  else
    raise warning 'FAIL  is_my_patient returned false for a confirmed patient';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Doctor 2, whose request from the patient is still pending
-- ---------------------------------------------------------------------------

reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('medibridge.doctor2'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  patient_name text;
  check_ins int;
begin
  select count(*) into check_ins from public.check_ins
   where patient_id = current_setting('medibridge.patient')::uuid;
  select full_name into patient_name from public.profiles
   where id = current_setting('medibridge.patient')::uuid;

  if check_ins = 0 and patient_name is not null then
    raise notice 'PASS  doctor 2 sees the requester''s name (%) but none of their check-ins', patient_name;
  else
    raise warning 'FAIL  doctor 2: check-ins=%, name=%', check_ins, coalesce(patient_name, 'null');
  end if;
end $$;

do $$
begin
  if public.is_my_patient(current_setting('medibridge.patient')::uuid, false)
     and not public.is_my_patient(current_setting('medibridge.patient')::uuid, true) then
    raise notice 'PASS  a pending request counts as a patient, but not as a confirmed one';
  else
    raise warning 'FAIL  is_my_patient ignores the appointment status';
  end if;
end $$;

-- Cannot cancel a patient's appointment; only answer it.
do $$
declare
  target uuid;
begin
  select id into target from public.appointments
   where doctor_id = current_setting('medibridge.doctor2')::uuid and status = 'Pending'
   order by starts_at limit 1;

  if target is null then
    raise warning 'FAIL  no pending request to test with: run seed.sql again';
    return;
  end if;

  update public.appointments set status = 'Cancelled' where id = target;
  raise warning 'FAIL  doctor cancelled an appointment';
exception
  when insufficient_privilege then
    raise notice 'PASS  doctor cannot cancel an appointment';
  when others then
    raise warning 'FAIL  doctor cancel gave an unexpected error: %', sqlerrm;
end $$;

-- Confirming is the one write a doctor is allowed, and it unlocks check-ins.
do $$
declare
  target uuid;
  changed int;
  check_ins int;
begin
  select id into target from public.appointments
   where doctor_id = current_setting('medibridge.doctor2')::uuid and status = 'Pending'
   order by starts_at limit 1;

  update public.appointments set status = 'Confirmed' where id = target;
  get diagnostics changed = row_count;

  select count(*) into check_ins from public.check_ins
   where patient_id = current_setting('medibridge.patient')::uuid;

  if changed = 1 and check_ins > 0 then
    raise notice 'PASS  doctor 2 confirmed the request and now reads % check-ins', check_ins;
  else
    raise warning 'FAIL  doctor 2 could not confirm a pending request: rows=%, check-ins after confirming=%', changed, check_ins;
  end if;
end $$;

-- A doctor who switched off new appointments cannot be booked, even in a free slot.
do $$
declare
  doctor uuid := current_setting('medibridge.doctor2')::uuid;
  patient uuid := current_setting('medibridge.patient')::uuid;
  free_slot timestamptz;
begin
  update public.doctors set accepting = false where id = doctor;

  select ((d::timestamp + time '14:00') at time zone 'Asia/Kathmandu') into free_slot
    from generate_series(
      ((now() at time zone 'Asia/Kathmandu')::date + 1)::timestamp,
      ((now() at time zone 'Asia/Kathmandu')::date + 14)::timestamp,
      interval '1 day'
    ) as d
   where extract(dow from d) in (2, 4, 6)
   order by d limit 1 offset 1;

  begin
    insert into public.appointments (patient_id, doctor_id, starts_at)
    values (patient, doctor, free_slot);
    raise warning 'FAIL  a doctor who is not accepting appointments was booked';
  exception
    when check_violation then raise notice 'PASS  a doctor who is not accepting cannot be booked';
    when others then raise warning 'FAIL  closed-doctor booking gave %: %', sqlstate, sqlerrm;
  end;

  update public.doctors set accepting = true where id = doctor;
end $$;

-- ---------------------------------------------------------------------------
-- 5. The patient again: what the booking rules accept and refuse
-- ---------------------------------------------------------------------------

reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('medibridge.patient'), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

-- Cancelling now works, on the appointment doctor 2 just confirmed.
do $$
declare
  target uuid;
  changed int;
begin
  select id into target from public.appointments
   where patient_id = current_setting('medibridge.patient')::uuid and status = 'Confirmed'
   order by starts_at limit 1;

  update public.appointments set status = 'Cancelled' where id = target;
  get diagnostics changed = row_count;

  if changed = 1 then
    raise notice 'PASS  patient cancelled their own confirmed appointment';
  else
    raise warning 'FAIL  patient could not cancel a confirmed appointment';
  end if;
end $$;

do $$
declare
  doctor uuid := current_setting('medibridge.doctor1')::uuid;
  patient uuid := current_setting('medibridge.patient')::uuid;
  booked timestamptz;
  unavailable_day timestamptz;
begin
  select starts_at into booked from public.appointments
   where doctor_id = doctor and status in ('Pending', 'Confirmed')
   order by starts_at limit 1;

  select ((d::timestamp + time '10:30') at time zone 'Asia/Kathmandu') into unavailable_day
    from generate_series(
      ((now() at time zone 'Asia/Kathmandu')::date + 1)::timestamp,
      ((now() at time zone 'Asia/Kathmandu')::date + 14)::timestamp,
      interval '1 day'
    ) as d
   where not exists (
     select 1 from public.doctor_availability a
      where a.doctor_id = doctor and a.weekday = extract(dow from d)::smallint
   )
   order by d limit 1;

  begin
    insert into public.appointments (patient_id, doctor_id, starts_at)
    values (patient, doctor, now() - interval '1 day');
    raise warning 'FAIL  an appointment in the past was accepted';
  exception
    when check_violation then raise notice 'PASS  a past appointment is refused';
    when others then raise warning 'FAIL  past booking gave %: %', sqlstate, sqlerrm;
  end;

  begin
    insert into public.appointments (patient_id, doctor_id, starts_at)
    values (patient, doctor,
      ((booked at time zone 'Asia/Kathmandu') + interval '15 minutes') at time zone 'Asia/Kathmandu');
    raise warning 'FAIL  a time outside the four slots was accepted';
  exception
    when check_violation then raise notice 'PASS  a time outside the four slots is refused';
    when others then raise warning 'FAIL  off-slot booking gave %: %', sqlstate, sqlerrm;
  end;

  begin
    insert into public.appointments (patient_id, doctor_id, starts_at)
    values (patient, doctor, unavailable_day);
    raise warning 'FAIL  a day outside the doctor''s availability was accepted';
  exception
    when check_violation then raise notice 'PASS  a day outside the doctor''s availability is refused';
    when others then raise warning 'FAIL  unavailable-day booking gave %: %', sqlstate, sqlerrm;
  end;

  begin
    insert into public.appointments (patient_id, doctor_id, starts_at)
    values (patient, doctor, booked);
    raise warning 'FAIL  the same doctor and time was booked twice';
  exception
    when unique_violation then raise notice 'PASS  double booking the same doctor and time is refused';
    when others then raise warning 'FAIL  double booking gave %: %', sqlstate, sqlerrm;
  end;
end $$;

-- The booking that should work.
do $$
declare
  doctor uuid := current_setting('medibridge.doctor2')::uuid;
  free_slot timestamptz;
  new_id uuid;
begin
  select ((d::timestamp + time '14:00') at time zone 'Asia/Kathmandu') into free_slot
    from generate_series(
      ((now() at time zone 'Asia/Kathmandu')::date + 1)::timestamp,
      ((now() at time zone 'Asia/Kathmandu')::date + 14)::timestamp,
      interval '1 day'
    ) as d
   where extract(dow from d) in (2, 4, 6)
   order by d limit 1 offset 1;

  insert into public.appointments (patient_id, doctor_id, starts_at)
  values (current_setting('medibridge.patient')::uuid, doctor, free_slot)
  returning id into new_id;

  if new_id is not null then
    raise notice 'PASS  a valid request in a free slot was accepted as Pending';
  else
    raise warning 'FAIL  a valid request was not created';
  end if;
end $$;

rollback;

select 'Checks finished. Every notice above should say PASS.' as result;
