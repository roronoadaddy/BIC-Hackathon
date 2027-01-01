-- Keep the database approval boundary aligned with the admin doctor form.
-- Apply after 20270105000000_admin_doctor_invites_and_avatars.sql.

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
    select 1
    from public.doctors d
    where d.id = doctor_id
      and (
        lower(btrim(d.specialty)) in ('', 'not provided')
        or lower(btrim(d.place)) in ('', 'not provided')
        or nullif(btrim(d.qualifications), '') is null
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
