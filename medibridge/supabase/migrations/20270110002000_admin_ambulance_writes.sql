-- Admin-only writes for the ambulance fleet.
--
-- The fleet has no insert, update or delete grant for any client role, so these
-- functions are the only way the app can change it. Each one checks is_admin()
-- itself: the role check lives in the database, not only in the page that calls
-- it. Run once, after 20270110001000.

begin;

create function public.save_ambulance(
  p_id uuid,
  p_name text,
  p_driver text,
  p_plate text,
  p_area text,
  p_phone text,
  p_latitude double precision,
  p_longitude double precision,
  p_available boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change the ambulance fleet.'
      using errcode = '42501';
  end if;

  if length(btrim(coalesce(p_name, ''))) = 0 or length(btrim(p_name)) > 120
     or length(btrim(coalesce(p_area, ''))) = 0 or length(btrim(p_area)) > 120 then
    raise exception 'Enter a service name and an area (120 characters each).'
      using errcode = 'check_violation';
  end if;

  if coalesce(p_phone, '') !~ '^[0-9()+ -]{5,20}$' then
    raise exception 'Enter a phone number of 5 to 20 digits, spaces, or () + -.'
      using errcode = 'check_violation';
  end if;

  if (p_latitude is null) <> (p_longitude is null) then
    raise exception 'Set both the latitude and the longitude, or neither.'
      using errcode = 'check_violation';
  end if;

  if p_latitude is not null and (p_latitude < -90 or p_latitude > 90 or p_longitude < -180 or p_longitude > 180) then
    raise exception 'That base point is outside the map.' using errcode = 'check_violation';
  end if;

  if p_id is null then
    insert into public.ambulances
      (name, driver_name, number_plate, area, phone, base_latitude, base_longitude, available)
    values
      (btrim(p_name), nullif(btrim(coalesce(p_driver, '')), ''), nullif(btrim(coalesce(p_plate, '')), ''),
       btrim(p_area), btrim(p_phone), p_latitude, p_longitude, coalesce(p_available, true))
    returning id into saved;
  else
    update public.ambulances
      set name = btrim(p_name),
          driver_name = nullif(btrim(coalesce(p_driver, '')), ''),
          number_plate = nullif(btrim(coalesce(p_plate, '')), ''),
          area = btrim(p_area),
          phone = btrim(p_phone),
          base_latitude = p_latitude,
          base_longitude = p_longitude,
          available = coalesce(p_available, true)
      where id = p_id
      returning id into saved;

    if saved is null then
      raise exception 'That ambulance no longer exists.' using errcode = 'check_violation';
    end if;
  end if;

  return saved;
end;
$$;

create function public.delete_ambulance(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change the ambulance fleet.'
      using errcode = '42501';
  end if;

  -- The foreign key would refuse this too; a plain sentence is friendlier than
  -- a constraint name, and nothing with history should disappear silently.
  if exists (select 1 from public.ambulance_bookings b where b.ambulance_id = p_id) then
    raise exception 'This ambulance has bookings. Switch it to Not available instead.'
      using errcode = 'check_violation';
  end if;

  delete from public.ambulances where id = p_id;
end;
$$;

revoke all on function public.save_ambulance(uuid, text, text, text, text, text, double precision, double precision, boolean) from public, anon;
revoke all on function public.delete_ambulance(uuid) from public, anon;
grant execute on function public.save_ambulance(uuid, text, text, text, text, text, double precision, double precision, boolean) to authenticated;
grant execute on function public.delete_ambulance(uuid) to authenticated;

commit;
