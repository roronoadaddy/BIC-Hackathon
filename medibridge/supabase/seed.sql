-- Fictional patient recovery-history fixtures only.
-- Doctor accounts and directory profiles must be created from Admin → Doctors.
-- Do not put real patient data or credentials in this file.
--
-- Set the email below to an existing test patient and run this file in the
-- Supabase SQL Editor. It does not create auth accounts or doctor profiles.
-- Safe to re-run: the check-ins are added only when the patient has none.

do $$
declare
  patient_email text := 'patient@example.com'; -- edit me
  test_patient_id uuid;
begin
  select u.id into test_patient_id
  from auth.users u
  where lower(u.email) = lower(patient_email);

  if test_patient_id is null then
    raise notice 'Register the test patient, update patient_email, and run this file again.';
    return;
  end if;

  if not exists (
    select 1 from public.check_ins c where c.patient_id = test_patient_id
  ) then
    insert into public.check_ins (patient_id, recorded_on, pain, temperature, notes)
    select
      test_patient_id,
      (now() at time zone 'Asia/Kathmandu')::date + offset_days,
      pain,
      temperature,
      notes
    from (values
      (-6, 7::smallint, 37.8::numeric, ''),
      (-4, 5::smallint, 37.3::numeric, ''),
      (-2, 4::smallint, 37.0::numeric, ''),
      (0, 3::smallint, 36.8::numeric, 'Feeling a little better today.')
    ) as sample(offset_days, pain, temperature, notes);
  end if;

  raise notice 'Patient recovery-history fixtures are ready.';
end $$;

-- ---------------------------------------------------------------------------
-- Ambulance directory (patient emergency page)
-- ---------------------------------------------------------------------------
-- Deliberately empty: the fleet is real data, added and edited by an admin in
-- Admin -> Ambulances. Nothing here invents a service, its number or its
-- position, and the page lists exactly what is in the table.
