-- Admin-managed provider approval, with approved doctor profiles visible to
-- patients and other signed-in users.

alter table public.doctors
  add column approved boolean not null default true;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Doctor directory is readable by signed in users"
  on public.doctors;

create policy "Approved doctors are readable by signed in users"
  on public.doctors
  for select
  to authenticated
  using (
    approved
    or id = (select auth.uid())
    or (select public.is_admin())
  );

drop policy if exists "Signed in users can view doctor profiles"
  on public.profiles;

create policy "Signed in users can view approved doctor profiles"
  on public.profiles
  for select
  to authenticated
  using (
    role = 'doctor'
    and (
      id = (select auth.uid())
      or (select public.is_admin())
      or exists (
        select 1
        from public.doctors d
        where d.id = profiles.id
          and d.approved
      )
    )
  );

create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using ((select public.is_admin()));

create function public.set_doctor_approval(doctor_id uuid, is_approved boolean)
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

  update public.doctors
  set approved = is_approved
  where id = doctor_id;

  return found;
end;
$$;

revoke all on function public.set_doctor_approval(uuid, boolean) from public, anon;
grant execute on function public.set_doctor_approval(uuid, boolean) to authenticated;
