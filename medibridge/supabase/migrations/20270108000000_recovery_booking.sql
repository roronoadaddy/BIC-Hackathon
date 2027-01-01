-- Apply after the doctor onboarding migrations. Leave old appointments intact.
begin;

-- Also support a fresh installation that has not run ai_logs/recovery_review.sql.
alter table public.check_ins
  alter column temperature drop not null,
  add column if not exists ai_review jsonb;
create index if not exists check_ins_latest_visit_idx
  on public.check_ins (patient_id, created_at desc, id desc);

-- Optional directory field. A clinic's location is not a department.
alter table public.doctors add column if not exists department text;

-- Keep the medical handoff out of the appointment metadata used by analytics.
create table public.appointment_intakes (
  appointment_id uuid primary key references public.appointments(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  patient_name text not null,
  urgency text not null check (urgency in ('monitor', 'soon', 'today', 'unspecified')),
  main_problem text not null check (length(btrim(main_problem)) between 1 and 1000),
  symptoms text not null check (length(btrim(symptoms)) between 1 and 1000),
  onset text not null check (length(btrim(onset)) between 1 and 120),
  severity smallint not null check (severity between 1 and 10),
  feeling_now text not null check (length(btrim(feeling_now)) between 1 and 1000),
  temperature numeric(3,1) check (temperature between 30 and 45),
  medicines text not null check (length(btrim(medicines)) between 1 and 500),
  allergies text not null check (length(btrim(allergies)) between 1 and 500),
  check_in jsonb,
  ai_summary text check (length(ai_summary) <= 650),
  consented boolean not null check (consented)
);

alter table public.appointment_intakes enable row level security;
revoke all on public.appointment_intakes from public, anon, authenticated;
grant select on public.appointment_intakes to authenticated;
create policy "Only participants read the information shared for a visit"
on public.appointment_intakes for select to authenticated
using (
  exists (
    select 1 from public.appointments a
    join public.profiles p on p.id = (select auth.uid())
    where a.id = appointment_id and (
      (p.role = 'patient' and a.patient_id = p.id) or
      (p.role = 'doctor' and a.doctor_id = p.id and public.is_public_doctor(p.id))
    )
  )
);

-- Existing appointment read and status-change policies remain in force.
-- Do not allow a direct PostgREST insert to bypass the server checks or consent.
revoke insert on public.appointments from public, anon, authenticated;
drop policy if exists "Patients can request an appointment" on public.appointments;

-- Read only the caller's own latest entry. Neither endpoint accepts a patient id.
create function public.booking_context()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'name', p.full_name,
    'latest', (
      select jsonb_build_object('id', c.id, 'recorded_on', c.recorded_on, 'created_at', c.created_at,
        'pain', c.pain, 'temperature', c.temperature, 'notes', c.notes, 'review', c.ai_review)
      from public.check_ins c where c.patient_id = p.id
      order by c.created_at desc, c.id desc limit 1
    )
  )
  from public.profiles p where p.id = (select auth.uid()) and p.role = 'patient'
$$;

create function public.doctor_visit_details(visit_id uuid)
returns public.appointment_intakes language sql stable security invoker set search_path = '' as $$
  select i.* from public.appointment_intakes i
  join public.appointments a on a.id = i.appointment_id
  where i.appointment_id = visit_id and a.doctor_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'doctor')
$$;

revoke execute on function public.booking_context(), public.doctor_visit_details(uuid)
  from public, anon, authenticated;
grant execute on function public.booking_context(), public.doctor_visit_details(uuid) to authenticated;

-- Server-only capabilities. The signed-in API verifies the patient before these
-- calls. The slot query has to consider occupancy across all patients.
grant select (id, role, full_name) on public.profiles to service_role;
grant select (id, specialty, department, place, accepting, approved) on public.doctors to service_role;
grant select (doctor_id, weekday) on public.doctor_availability to service_role;
grant select (doctor_id, starts_at, status), insert (id, patient_id, doctor_id, starts_at)
  on public.appointments to service_role;
grant insert on public.appointment_intakes to service_role;

create function public.open_visit_slots(specialties text[], chosen_doctor uuid, today_only boolean)
returns table (id uuid, name text, specialty text, department text, place text, slots timestamptz[])
language sql stable security invoker set search_path = '' as $$
  with dates as (
    select (now() at time zone 'Asia/Kathmandu')::date + offset_day as day
    from generate_series(0, case when today_only then 0 else 14 end) offset_day
  ), times as (
    select extract(dow from dates.day)::smallint as weekday,
      (dates.day + t) at time zone 'Asia/Kathmandu' as start_time
    from dates cross join unnest(array[time '09:00', time '10:30', time '14:00', time '15:30']) t
  )
  select d.id, p.full_name, d.specialty, nullif(btrim(d.department), ''), d.place,
    array_agg(times.start_time order by times.start_time)
  from public.doctors d join public.profiles p on p.id = d.id
  join public.doctor_availability av on av.doctor_id = d.id
  join times on av.weekday = times.weekday
  where p.role = 'doctor' and d.approved and d.accepting
    and nullif(btrim(p.full_name), '') is not null
    and ((chosen_doctor is not null and d.id = chosen_doctor)
      or (chosen_doctor is null and lower(btrim(d.specialty)) = any(specialties)))
    and times.start_time > now()
    and not exists (
      select 1 from public.appointments a
      where a.doctor_id = d.id and a.status in ('Pending', 'Confirmed')
        and a.starts_at >= times.start_time and a.starts_at < times.start_time + interval '1 minute'
    )
  group by d.id, p.full_name
  order by min(times.start_time), p.full_name, d.id
$$;

create function public.submit_visit(
  patient uuid, provider uuid, slot_time timestamptz, shared jsonb, consent boolean
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  visit uuid := gen_random_uuid();
begin
  if consent is not true or not exists (
    select 1 from public.profiles p where p.id = patient and p.role = 'patient'
      and coalesce(p.full_name, '') = shared->>'patientName'
  ) then
    raise exception 'Patient and consent required' using errcode = '42501';
  end if;

  -- Recheck the exact instant, including seconds, immediately before inserting.
  -- appointments_no_double_booking arbitrates concurrent submissions.
  if not exists (
    select 1 from public.open_visit_slots(null, provider, shared->>'urgency' = 'today') d
    where slot_time = any(d.slots)
  ) then
    raise exception 'Slot unavailable' using errcode = '23505';
  end if;

  insert into public.appointments (id, patient_id, doctor_id, starts_at)
    values (visit, patient, provider, slot_time);
  insert into public.appointment_intakes (
    appointment_id, patient_name, urgency, main_problem, symptoms, onset, severity,
    feeling_now, temperature, medicines, allergies, check_in, ai_summary, consented
  ) values (
    visit, shared->>'patientName', shared->>'urgency', shared->>'mainProblem',
    shared->>'symptoms', shared->>'onset', (shared->>'severity')::smallint,
    shared->>'feelingNow', (shared->>'temperature')::numeric, shared->>'medicines',
    shared->>'allergies', nullif(shared->'checkIn','null'::jsonb), shared->>'aiSummary', true
  );
  return visit;
end;
$$;

revoke execute on function public.open_visit_slots(text[], uuid, boolean),
  public.submit_visit(uuid, uuid, timestamptz, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.open_visit_slots(text[], uuid, boolean),
  public.submit_visit(uuid, uuid, timestamptz, jsonb, boolean) to service_role;
commit;
