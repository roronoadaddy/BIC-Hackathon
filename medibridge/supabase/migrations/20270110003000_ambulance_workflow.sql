-- Review after 20270110002000. Preserve existing bookings and their closing trigger.
begin;
alter table public.ambulance_bookings
  add column stage text not null default 'Requested'
    check (stage in ('Requested','Assigned','En route','Arrived')),
  add column assigned_to uuid references public.profiles(id) on delete set null,
  add column updated_at timestamptz;
alter table public.ambulance_bookings alter column updated_at set default now();

-- The existing partial unique index still protects the vehicle until closure.
-- Lock the patient profile to serialize requests even for different vehicles.
create function public.guard_ambulance_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  actor_role text;
begin
  select role into actor_role from public.profiles where id = actor for update;
  if actor_role is null then raise insufficient_privilege; end if;
  if tg_op = 'INSERT' then
    if actor_role <> 'patient' or new.patient_id <> actor or new.status <> 'Booked'
       or new.stage <> 'Requested' or new.assigned_to is not null
       or length(regexp_replace(new.patient_phone, '[^0-9]', '', 'g')) < 5
    then raise insufficient_privilege; end if;
    if exists (select 1 from public.ambulance_bookings where patient_id = actor and status = 'Booked')
    then raise unique_violation; end if;
    perform 1 from public.ambulances where id = new.ambulance_id and available for update;
    if not found then raise check_violation; end if;
  elsif old.status <> 'Booked' then
    raise check_violation;
  elsif new.status <> 'Booked' then
    if new.stage <> old.stage or not (
      actor_role = 'admin'
      or (actor_role = 'patient' and old.patient_id = actor and new.status = 'Cancelled')
      or (actor_role = 'emergency' and actor is not distinct from old.assigned_to
          and (new.status = 'Cancelled' or old.stage = 'Arrived'))
    ) then raise insufficient_privilege; end if;
  elsif actor_role = 'emergency' and old.stage = 'Requested' and new.stage = 'Assigned' then
    perform 1 from public.ambulances where id = new.ambulance_id and available for update;
    if not found then raise check_violation; end if;
    new.assigned_to := actor;
  elsif actor_role = 'emergency' and old.assigned_to = actor and (
    (old.stage = 'Assigned' and new.stage = 'En route') or
    (old.stage = 'En route' and new.stage = 'Arrived')
  ) then
    null;
  else
    raise insufficient_privilege;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.guard_ambulance_booking() from public, anon, authenticated;
create trigger guard_ambulance_booking before insert or update of stage, status
  on public.ambulance_bookings for each row execute function public.guard_ambulance_booking();

revoke insert, update on public.ambulance_bookings from public, anon, authenticated;
grant insert (patient_id, ambulance_id, patient_phone, pickup_latitude, pickup_longitude),
      update (stage,status) on public.ambulance_bookings to authenticated;

alter policy "Patients can close their own booking" on public.ambulance_bookings
  with check (patient_id = (select auth.uid()) and status = 'Cancelled');
create policy "Staff see open requests and their own trips" on public.ambulance_bookings
  for select to authenticated using (
    ((status = 'Booked' and stage = 'Requested') or assigned_to = (select auth.uid()))
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'emergency')
  );
create policy "Staff claim requests and progress their trips" on public.ambulance_bookings
  for update to authenticated using (
    status = 'Booked' and (stage = 'Requested' or assigned_to = (select auth.uid()))
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'emergency')
  ) with check (
    assigned_to = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'emergency')
  );
create index ambulance_staff_history on public.ambulance_bookings (assigned_to, created_at desc);
commit;
