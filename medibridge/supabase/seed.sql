-- Fictional seed data for the MediBridge prototype. No real patient, doctor or
-- health information belongs in this file.
--
-- HOW TO LINK A TEST DOCTOR ACCOUNT
--   1. Register the accounts in the app (or in Supabase → Authentication):
--        1 patient, 2 doctors. Every signup is a patient; a doctor is promoted
--        here, by hand, which is the only way a role ever changes.
--   2. Put the three email addresses in the `emails` block below.
--   3. Run this whole file in the Supabase SQL Editor.
--   Then log in as each account. The patient has one confirmed appointment with
--   doctor 1 (so doctor 1 can read their check-ins) and one pending request with
--   doctor 2 (so the confirm/decline path has something to act on).
--
-- Safe to re-run: every insert is guarded. Run it after the workspace schema
-- migration, not before.

do $$
declare
  patient_email text := 'patient@example.com';  -- edit me
  doctor1_email text := 'doctor1@example.com';  -- edit me
  doctor2_email text := 'doctor2@example.com';  -- edit me

  v_patient_id uuid;
  v_doctor1_id uuid;
  v_doctor2_id uuid;

  v_confirmed_at timestamptz;
  v_pending_at timestamptz;
begin
  select id into v_patient_id from auth.users where lower(email) = lower(patient_email);
  select id into v_doctor1_id from auth.users where lower(email) = lower(doctor1_email);
  select id into v_doctor2_id from auth.users where lower(email) = lower(doctor2_email);

  if v_patient_id is null or v_doctor1_id is null or v_doctor2_id is null then
    raise notice 'Register the patient and both doctor accounts first, then run this file again.';
    return;
  end if;

  -- Promote the two doctors. Role changes happen here and nowhere else.
  update public.profiles set role = 'doctor' where id in (v_doctor1_id, v_doctor2_id);

  insert into public.doctors (id, specialty, place, years, keywords)
  values
    (v_doctor1_id, 'General Physician', 'Patan Care Clinic, Lalitpur', 9,
     'fever cough fatigue headache general'),
    (v_doctor2_id, 'Cardiologist', 'Himal Heart Centre, Kathmandu', 12,
     'palpitations heart blood pressure')
  on conflict (id) do nothing;

  -- Monday, Wednesday, Friday for doctor 1; Tuesday, Thursday, Saturday for
  -- doctor 2. Weekdays are 0 = Sunday … 6 = Saturday.
  insert into public.doctor_availability (doctor_id, weekday)
  select v_doctor1_id, day from unnest(array[1, 3, 5]::smallint[]) as day
  on conflict do nothing;

  insert into public.doctor_availability (doctor_id, weekday)
  select v_doctor2_id, day from unnest(array[2, 4, 6]::smallint[]) as day
  on conflict do nothing;

  -- A week of recovery check-ins for the patient.
  insert into public.check_ins (patient_id, recorded_on, pain, temperature, notes)
  select v_patient_id,
         (now() at time zone 'Asia/Kathmandu')::date + offset_days,
         pain,
         temperature,
         notes
  from (values
    (-6, 7::smallint, 37.8::numeric, ''),
    (-4, 5::smallint, 37.3::numeric, ''),
    (-2, 4::smallint, 37.0::numeric, ''),
    (0,  3::smallint, 36.8::numeric, 'Feeling a little better today.')
  ) as rows(offset_days, pain, temperature, notes)
  where not exists (
    select 1 from public.check_ins c where c.patient_id = v_patient_id
  );

  -- The next day these doctors work, at a slot, in Nepal time. These values
  -- must satisfy the validate_booking trigger, which is the point.
  select (d::timestamp + time '10:30') at time zone 'Asia/Kathmandu'
    into v_confirmed_at
    from generate_series(
      ((now() at time zone 'Asia/Kathmandu')::date + 1)::timestamp,
      ((now() at time zone 'Asia/Kathmandu')::date + 14)::timestamp,
      interval '1 day'
    ) as d
   where extract(dow from d) in (1, 3, 5)
   order by d
   limit 1;

  select (d::timestamp + time '14:00') at time zone 'Asia/Kathmandu'
    into v_pending_at
    from generate_series(
      ((now() at time zone 'Asia/Kathmandu')::date + 1)::timestamp,
      ((now() at time zone 'Asia/Kathmandu')::date + 14)::timestamp,
      interval '1 day'
    ) as d
   where extract(dow from d) in (2, 4, 6)
   order by d
   limit 1;

  if not exists (
    select 1 from public.appointments a
    where a.patient_id = v_patient_id and a.doctor_id = v_doctor1_id
  ) then
    insert into public.appointments (patient_id, doctor_id, starts_at, status)
    values (v_patient_id, v_doctor1_id, v_confirmed_at, 'Confirmed');
  end if;

  if not exists (
    select 1 from public.appointments a
    where a.patient_id = v_patient_id and a.doctor_id = v_doctor2_id
  ) then
    insert into public.appointments (patient_id, doctor_id, starts_at, status)
    values (v_patient_id, v_doctor2_id, v_pending_at, 'Pending');
  end if;

  raise notice 'Seeded: 2 doctors, their availability, 4 check-ins, 1 confirmed and 1 pending appointment.';
end $$;
