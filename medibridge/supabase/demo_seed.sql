-- Fictional UI fixtures for a disposable MediBridge demo project only.
-- Never run this against production or accounts containing real patient data.
--
-- Create two patient accounts and two doctor accounts first. Doctors must be
-- invited through Admin -> Doctors. Then replace the four email addresses below.
-- This script does not create auth users or change anyone's role.
--
-- Safe to rerun for the same four accounts. It replaces the selected demo
-- doctors' directory details and availability and upserts the fixture rows.
-- It intentionally does not seed ambulance services, phone numbers, pickup
-- locations, or transport bookings.

-- Run this entire DO statement in one go. It is atomic and creates its own
-- temporary table so no earlier SQL Editor session is required.
do $$
declare
  patient_one_email text := 'aarambhaneupane61@gmail.com'; -- edit me
  patient_two_email text := 'sureshbhattarai102@gmail.com'; -- edit me
  doctor_one_email text := 'sunilchauhan1112226@gmail.com'; -- edit me
  doctor_two_email text := 'alshanrizal69@gmail.com'; -- edit me
  patient_one_id uuid;
  patient_two_id uuid;
  doctor_one_id uuid;
  doctor_two_id uuid;
begin
  select u.id into patient_one_id
  from auth.users u join public.profiles p on p.id = u.id
  where lower(u.email) = lower(patient_one_email) and p.role = 'patient';

  select u.id into patient_two_id
  from auth.users u join public.profiles p on p.id = u.id
  where lower(u.email) = lower(patient_two_email) and p.role = 'patient';

  select u.id into doctor_one_id
  from auth.users u join public.profiles p on p.id = u.id
  where lower(u.email) = lower(doctor_one_email) and p.role = 'doctor';

  select u.id into doctor_two_id
  from auth.users u join public.profiles p on p.id = u.id
  where lower(u.email) = lower(doctor_two_email) and p.role = 'doctor';

  if patient_one_id is null or patient_two_id is null
     or doctor_one_id is null or doctor_two_id is null then
    raise exception
      'Register two test patients, invite two test doctors, and update the four emails at the top of supabase/demo_seed.sql.';
  end if;

  if not exists (select 1 from public.doctors where id = doctor_one_id)
     or not exists (select 1 from public.doctors where id = doctor_two_id) then
    raise exception 'Create both doctor directory entries through Admin -> Doctors before running this seed.';
  end if;

  update public.profiles
  set full_name = 'Demo Patient One', city = 'Kathmandu'
  where id = patient_one_id;

  update public.profiles
  set full_name = 'Demo Patient Two', city = 'Pokhara'
  where id = patient_two_id;

  update public.profiles
  set full_name = 'Dr. Mira Example (Demo)', city = 'Kathmandu'
  where id = doctor_one_id;

  update public.profiles
  set full_name = 'Dr. Arjun Example (Demo)', city = 'Pokhara'
  where id = doctor_two_id;

  update public.doctors
  set specialty = 'Cardiologist',
      department = 'Cardiology (Demo)',
      place = 'MediBridge Demo Clinic (not a real clinic)',
      years = 8,
      keywords = 'cardiology, heart health, hypertension, varicose veins, demo',
      qualifications = 'Fictional demo profile; not a real clinician.',
      bio = 'DEMO ONLY: fictional profile for interface testing. Hypertension and varicose veins are directory search labels only, not diagnoses or care recommendations. Not a real doctor or provider.',
      accepting = true,
      approved = true,
      avatar_path = null
  where id = doctor_one_id;

  update public.doctors
  set specialty = 'Dermatologist',
      department = 'Dermatology (Demo)',
      place = 'MediBridge Demo Clinic (not a real clinic)',
      years = 6,
      keywords = 'dermatology, skin health, psoriasis, impetigo, fungal infection, chicken pox, drug reaction, allergy, demo',
      qualifications = 'Fictional demo profile; not a real clinician.',
      bio = 'DEMO ONLY: fictional profile for interface testing. Psoriasis, impetigo, fungal infection, chicken pox, drug reaction, and allergy are directory search labels only, not diagnoses or care recommendations. Not a real doctor or provider.',
      accepting = true,
      approved = true,
      avatar_path = null
  where id = doctor_two_id;

  delete from public.doctor_availability
  where doctor_id in (doctor_one_id, doctor_two_id);

  insert into public.doctor_availability (doctor_id, weekday)
  values
    (doctor_one_id, 1), (doctor_one_id, 3), (doctor_one_id, 5),
    (doctor_two_id, 2), (doctor_two_id, 4), (doctor_two_id, 6);

  create temporary table demo_seed_visits (
    visit_no smallint primary key,
    appointment_id uuid not null unique,
    patient_id uuid not null,
    doctor_id uuid not null,
    starts_at timestamptz not null,
    status text not null
  ) on commit drop;

  insert into pg_temp.demo_seed_visits
    (visit_no, appointment_id, patient_id, doctor_id, starts_at, status)
  with doctors as (
    select 1::smallint as doctor_number, doctor_one_id as doctor_id
    union all
    select 2::smallint, doctor_two_id
  ),
  candidates as (
    select
      d.doctor_number,
      d.doctor_id,
      (((now() at time zone 'Asia/Kathmandu')::date + days.day_offset)
        + offered.slot_time) at time zone 'Asia/Kathmandu' as starts_at
    from doctors d
    join public.doctor_availability availability
      on availability.doctor_id = d.doctor_id
    cross join generate_series(1, 30) as days(day_offset)
    cross join (values
      (time '09:00'), (time '10:30'), (time '14:00'), (time '15:30')
    ) as offered(slot_time)
    where availability.weekday = extract(dow from
      (now() at time zone 'Asia/Kathmandu')::date + days.day_offset
    )::smallint
  ),
  available_candidates as (
    select c.*
    from candidates c
    where c.starts_at > now()
      and not exists (
        select 1
        from public.appointments existing
        where existing.doctor_id = c.doctor_id
          and existing.starts_at = c.starts_at
          and existing.status in ('Pending', 'Confirmed')
          and existing.id not in (
            md5(patient_one_id::text || ':demo-appointment:' || c.doctor_id::text || ':1')::uuid,
            md5(patient_one_id::text || ':demo-appointment:' || c.doctor_id::text || ':2')::uuid,
            md5(patient_two_id::text || ':demo-appointment:' || c.doctor_id::text || ':1')::uuid,
            md5(patient_two_id::text || ':demo-appointment:' || c.doctor_id::text || ':2')::uuid
          )
      )
  ),
  ranked as (
    select
      c.*,
      row_number() over (
        partition by c.doctor_number order by c.starts_at
      )::smallint as doctor_slot
    from available_candidates c
  ),
  assigned as (
    select
      r.*,
      case
        when r.doctor_number = 1 and r.doctor_slot = 1 then patient_one_id
        when r.doctor_number = 1 and r.doctor_slot = 2 then patient_two_id
        when r.doctor_number = 2 and r.doctor_slot = 1 then patient_two_id
        else patient_one_id
      end as patient_id
    from ranked r
    where r.doctor_slot <= 2
  )
  select
    ((doctor_number - 1) * 2 + doctor_slot)::smallint,
    md5(patient_id::text || ':demo-appointment:' || doctor_id::text || ':' || doctor_slot::text)::uuid,
    patient_id,
    doctor_id,
    starts_at,
    case when doctor_slot = 1 then 'Confirmed' else 'Pending' end
  from assigned;

  if (select count(*) from pg_temp.demo_seed_visits) <> 4 then
    raise exception 'Could not find four free demo appointment slots in the next 30 days.';
  end if;

  insert into public.appointments (id, patient_id, doctor_id, starts_at, status)
  select appointment_id, patient_id, doctor_id, starts_at, status
  from pg_temp.demo_seed_visits
  on conflict (id) do update
    set starts_at = excluded.starts_at,
        status = excluded.status;

  -- consented=true satisfies the required field for synthetic fixture rows;
  -- it does not represent consent from a real person.
  insert into public.appointment_intakes (
    appointment_id, patient_name, urgency, main_problem, symptoms, onset,
    severity, feeling_now, temperature, medicines, allergies, check_in,
    ai_summary, consented
  )
  select
    v.appointment_id,
    p.full_name,
    case when v.visit_no in (1, 3) then 'monitor' else 'soon' end,
    'DEMO ONLY: routine follow-up example.',
    'DEMO ONLY: placeholder symptoms for interface testing.',
    'Demo entry',
    case when v.visit_no in (1, 3) then 2 else 3 end,
    'DEMO ONLY: sample status for interface testing; not a real patient report.',
    case when v.visit_no in (1, 3) then 36.8 else 37.1 end,
    'None recorded (demo)',
    'None recorded (demo)',
    jsonb_build_object(
      'pain', case when v.visit_no in (1, 3) then 2 else 3 end,
      'notes', 'DEMO ONLY: synthetic intake for interface testing.'
    ),
    'DEMO ONLY: synthetic intake; not clinical advice.',
    true
  from pg_temp.demo_seed_visits v
  join public.profiles p on p.id = v.patient_id
  on conflict (appointment_id) do update
    set patient_name = excluded.patient_name,
        urgency = excluded.urgency,
        main_problem = excluded.main_problem,
        symptoms = excluded.symptoms,
        onset = excluded.onset,
        severity = excluded.severity,
        feeling_now = excluded.feeling_now,
        temperature = excluded.temperature,
        medicines = excluded.medicines,
        allergies = excluded.allergies,
        check_in = excluded.check_in,
        ai_summary = excluded.ai_summary,
        consented = excluded.consented;

  insert into public.check_ins (
    id, patient_id, recorded_on, pain, temperature, notes
  )
  with patients as (
    select patient_one_id as patient_id
    union all
    select patient_two_id
  ),
  samples(sample_no, day_offset, pain, temperature) as (
    values
      (1, -6, 7::smallint, 37.8::numeric),
      (2, -4, 5::smallint, 37.3::numeric),
      (3, -2, 4::smallint, 37.0::numeric),
      (4,  0, 3::smallint, 36.8::numeric)
  )
  select
    md5(p.patient_id::text || ':demo-check-in:' || s.sample_no::text)::uuid,
    p.patient_id,
    (now() at time zone 'Asia/Kathmandu')::date + s.day_offset,
    s.pain,
    s.temperature,
    'DEMO ONLY: synthetic recovery entry; not a real patient report or medical advice.'
  from patients p cross join samples s
  on conflict (id) do update
    set recorded_on = excluded.recorded_on,
        pain = excluded.pain,
        temperature = excluded.temperature,
        notes = excluded.notes;

  insert into public.account_settings (user_id, preferences, details)
  values
    (
      patient_one_id,
      '{"mode":"light","presetName":"Mint Leaf","background":"#f4fbf8","foreground":"#17362f","accent":"#81f4e1","uiSize":14,"contentSize":16,"reduceMotion":false}'::jsonb,
      '{"nickname":"Demo One","language":"English"}'::jsonb
    ),
    (
      patient_two_id,
      '{"mode":"light","presetName":"Ocean","background":"#f3f9fb","foreground":"#15384a","accent":"#55b9d1","uiSize":16,"contentSize":18,"reduceMotion":false}'::jsonb,
      '{"nickname":"Demo Two","language":"English"}'::jsonb
    )
  on conflict (user_id) do update
    set preferences = excluded.preferences,
        details = excluded.details;

  raise notice 'Demo patient profiles, doctor directory, schedules, future visits, intakes, check-ins, and patient preferences are ready.';
end
$$;
