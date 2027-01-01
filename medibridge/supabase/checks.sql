-- MediBridge security checks: the rules you cannot see by clicking around.
--
-- HOW TO RUN
--   1. Register a test patient and bootstrap an admin.
--   2. In Admin → Doctors, create doctor1@example.com and doctor2@example.com,
--      using Mon/Wed/Fri for doctor 1 and Tue/Thu/Sat for doctor 2.
--   3. Accept both invitations and approve both profiles. Use the app to create
--      a confirmed appointment with doctor 1 and a pending one with doctor 2.
--   4. Replace the patient and doctor example emails below with existing
--      Supabase Auth emails, run seed.sql, then run this file.
--   5. Read the messages: every line should say PASS. A FAIL line names the rule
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
  coalesce(
    (select id::text from auth.users where lower(email) = lower('patient@example.com')),
    ''
  ),
  true
);
select set_config(
  'medibridge.doctor1',
  coalesce(
    (select id::text from auth.users where lower(email) = lower('doctor1@example.com')),
    ''
  ),
  true
);
select set_config(
  'medibridge.doctor2',
  coalesce(
    (select id::text from auth.users where lower(email) = lower('doctor2@example.com')),
    ''
  ),
  true
);
select set_config(
  'medibridge.admin',
  coalesce(
    (select id::text from auth.users where lower(email) = lower('admin@example.com')),
    ''
  ),
  true
);

do $$
begin
  if nullif(current_setting('medibridge.patient', true), '') is null
     or nullif(current_setting('medibridge.doctor1', true), '') is null
     or nullif(current_setting('medibridge.doctor2', true), '') is null then
    raise exception 'Test account not found: replace the patient and doctor example emails at the top with existing Supabase Auth emails, then run this file again.';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Public visitors see approved doctor details, not patient records
-- ---------------------------------------------------------------------------

reset role;
set local role anon;

do $$
declare
  patient_profiles int;
  doctor_profiles int;
  doctor_rows int;
  public_directory int;
begin
  select count(id) into patient_profiles
  from public.profiles
  where id = current_setting('medibridge.patient')::uuid;

  select count(id) into doctor_profiles from public.profiles;
  select count(id) into doctor_rows from public.doctors;
  select count(*) into public_directory from public.public_doctor_directory();

  if patient_profiles = 0
     and doctor_profiles >= 2
     and doctor_profiles = doctor_rows
     and doctor_rows = public_directory then
    raise notice 'PASS  public reads see approved doctor profiles, not patient profiles';
  else
    raise warning 'FAIL  public profile isolation: patient=%, profiles=%, doctor rows=%, safe directory=%',
      patient_profiles, doctor_profiles, doctor_rows, public_directory;
  end if;

  begin
    perform role from public.profiles limit 1;
    raise warning 'FAIL  public visitors can read account roles';
  exception
    when insufficient_privilege then
      raise notice 'PASS  public visitors cannot read account roles';
  end;

  begin
    perform id from public.check_ins limit 1;
    raise warning 'FAIL  public visitors can read patient check-ins';
  exception
    when insufficient_privilege then
      raise notice 'PASS  public visitors cannot read patient check-ins';
  end;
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

-- A new check-in can request a review. Only the server can attach the result.
do $$
declare
  entry_id uuid;
begin
  insert into public.check_ins (patient_id, pain, notes, ai_review)
  values (auth.uid(), 2, 'Policy check', '{"status":"pending","language":"en","details":{}}')
  returning id into entry_id;
  perform set_config('medibridge.test_check_in', entry_id::text, true);
  raise notice 'PASS  patient submitted a pending check-in';

  if has_column_privilege(current_user, 'public.check_ins', 'ai_review', 'UPDATE') then
    raise warning 'FAIL  patient can overwrite the review column';
  else
    raise notice 'PASS  patient cannot overwrite generated reviews';
  end if;

  begin
    insert into public.check_ins (patient_id, pain, notes, ai_review)
    values (auth.uid(), 2, 'Policy check', '{"status":"review","language":"en","details":{}}');
    raise warning 'FAIL  patient submitted a completed review';
  exception when insufficient_privilege then
    raise notice 'PASS  patient cannot submit a completed review';
  end;
end $$;

reset role;
set local role service_role;
do $$
begin
  update public.check_ins set ai_review = '{"status":"review"}'
  where id = current_setting('medibridge.test_check_in')::uuid
    and patient_id = current_setting('medibridge.patient')::uuid
    and ai_review ->> 'status' = 'pending';
  if found then
    raise notice 'PASS  server attached the review to the pending submission';
  else
    raise warning 'FAIL  server could not save the review';
  end if;
end $$;
reset role;
set local role authenticated;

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

do $$
begin
  perform public.set_user_role(
    current_setting('medibridge.patient')::uuid,
    'doctor'
  );
  raise warning 'FAIL  patient called the admin role-change function';
exception
  when sqlstate 'P0001' then
    raise notice 'PASS  patient cannot use the admin role-change function';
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
  profile_name text;
  care_team_name text;
  check_ins int;
  foreign_rows int;
begin
  select count(*) into check_ins from public.check_ins
   where patient_id = current_setting('medibridge.patient')::uuid;
  select count(*) into foreign_rows from public.appointments
   where doctor_id = current_setting('medibridge.doctor2')::uuid;
  select full_name into profile_name from public.profiles
   where id = current_setting('medibridge.patient')::uuid;
  select full_name into care_team_name from public.doctor_patient_names()
   where id = current_setting('medibridge.patient')::uuid;

  if check_ins > 0 and foreign_rows = 0
     and profile_name is null and care_team_name is not null then
    raise notice 'PASS  doctor 1 reads confirmed-care check-ins for % without reading the profile row',
      care_team_name;
  else
    raise warning 'FAIL  doctor 1: check-ins=%, foreign appointments=%, direct name=%, care-team name=%',
      check_ins, foreign_rows, profile_name, care_team_name;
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
  profile_name text;
  care_team_name text;
  check_ins int;
begin
  select count(*) into check_ins from public.check_ins
   where patient_id = current_setting('medibridge.patient')::uuid;
  select full_name into profile_name from public.profiles
   where id = current_setting('medibridge.patient')::uuid;
  select full_name into care_team_name from public.doctor_patient_names()
   where id = current_setting('medibridge.patient')::uuid;

  if check_ins = 0 and profile_name is null and care_team_name is null then
    raise notice 'PASS  doctor 2 cannot see patient identity or check-ins before confirmation';
  else
    raise warning 'FAIL  doctor 2: check-ins=%, direct name=%, care-team name=%',
      check_ins, profile_name, care_team_name;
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
    raise warning 'FAIL  no pending request to test with: create one in the app first';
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
  care_team_name text;
begin
  select id into target from public.appointments
   where doctor_id = current_setting('medibridge.doctor2')::uuid and status = 'Pending'
   order by starts_at limit 1;

  update public.appointments set status = 'Confirmed' where id = target;
  get diagnostics changed = row_count;

  select count(*) into check_ins from public.check_ins
   where patient_id = current_setting('medibridge.patient')::uuid;
  select full_name into care_team_name from public.doctor_patient_names()
   where id = current_setting('medibridge.patient')::uuid;

  if changed = 1 and check_ins > 0 and care_team_name is not null then
    raise notice 'PASS  doctor 2 confirmed the request and receives limited identity plus % check-ins',
      check_ins;
  else
    raise warning 'FAIL  doctor 2 confirmation: rows=%, check-ins=%, care-team name=%',
      changed, check_ins, care_team_name;
  end if;
end $$;

-- Doctor changes availability. The booking trigger now runs on server writes.
select public.set_doctor_accepting(false);
reset role;
set local role service_role;
do $$
declare
  doctor uuid := current_setting('medibridge.doctor2')::uuid;
  patient uuid := current_setting('medibridge.patient')::uuid;
  free_slot timestamptz;
begin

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

end $$;
reset role;
set local role authenticated;
select public.set_doctor_accepting(true);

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
begin
  if has_table_privilege(current_user, 'public.appointments', 'insert') then
    raise exception 'Unexpected direct appointment insert permission';
  end if;
end $$;

-- Test the booking constraints under the same role as the server.
reset role;
set local role service_role;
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

  select public.submit_visit(p.id, doctor, free_slot,
    jsonb_build_object('patientName', p.full_name, 'urgency', 'unspecified',
      'mainProblem', 'test', 'symptoms', 'test', 'onset', 'today', 'severity', 1,
      'feelingNow', 'test', 'medicines', 'none', 'allergies', 'none'), true)
  into new_id from public.profiles p where p.id = current_setting('medibridge.patient')::uuid;

  if new_id is not null then
    raise notice 'PASS  a valid request in a free slot was accepted as Pending';
  else
    raise warning 'FAIL  a valid request was not created';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Optional admin checks (register admin@example.com to run these)
-- ---------------------------------------------------------------------------

reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', nullif(current_setting('medibridge.admin'), ''), 'role', 'authenticated')::text,
  true
);
set local role authenticated;

do $$
declare
  admin_id uuid := nullif(current_setting('medibridge.admin'), '')::uuid;
  target_patient_id uuid := current_setting('medibridge.patient')::uuid;
  patient_profiles int;
  patient_appointments int;
  patient_checks int;
  changed boolean;
  assigned_role text;
begin
  if admin_id is null then
    raise notice 'SKIP  admin checks: register admin@example.com to exercise admin policies';
    return;
  end if;

  if not public.is_admin() then
    raise notice 'SKIP  admin checks: promote admin@example.com first';
    return;
  end if;

  begin
    perform public.set_user_role(target_patient_id, 'doctor');
    raise warning 'FAIL  admin converted a patient account into a doctor';
  exception
    when sqlstate 'P0001' then
      raise notice 'PASS  doctor accounts cannot be created through user-role changes';
    when others then
      raise warning 'FAIL  patient-to-doctor role change gave %: %', sqlstate, sqlerrm;
  end;

  select count(*) into patient_profiles
  from public.profiles
  where id = target_patient_id and role = 'patient';
  select count(*) into patient_appointments
  from public.appointments a
  where a.patient_id = target_patient_id;
  select count(*) into patient_checks
  from public.check_ins c
  where c.patient_id = target_patient_id;

  if patient_profiles = 1 and patient_appointments >= 2 and patient_checks > 0 then
    raise notice 'PASS  admin can view patient profile, appointments and check-ins';
  else
    raise warning 'FAIL  admin patient access: profiles=%, appointments=%, check-ins=%',
      patient_profiles, patient_appointments, patient_checks;
  end if;

  changed := public.set_user_role(target_patient_id, 'emergency');
  select p.role into assigned_role
  from public.profiles p
  where p.id = target_patient_id;
  perform public.set_user_role(target_patient_id, 'patient');

  if changed and assigned_role = 'emergency' then
    raise notice 'PASS  admin role changes use the protected role function';
  else
    raise warning 'FAIL  admin role assignment: changed=%, role=%', changed, assigned_role;
  end if;
end $$;

rollback;

select 'Checks finished. Every notice above should say PASS.' as result;
