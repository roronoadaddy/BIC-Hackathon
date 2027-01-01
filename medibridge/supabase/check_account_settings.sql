-- Run in an isolated test database after migrations. No data survives.
begin;
insert into auth.users (id) values
('00000000-0000-4000-8000-000000001001'),
('00000000-0000-4000-8000-000000001002');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000001001';
insert into public.account_settings(user_id, details)
values (auth.uid(), '{"nickname":"Example"}')
on conflict (user_id) do update set details = excluded.details;
insert into public.account_settings(user_id, preferences)
values (auth.uid(), '{"mode":"dark"}')
on conflict (user_id) do update set preferences = excluded.preferences;
update public.account_settings set photo = 'data:image/png;base64,iVBORw0KGgo=' where user_id = auth.uid();
do $$
begin
  if not exists (select from public.account_settings where details->>'nickname' = 'Example'
      and preferences->>'mode' = 'dark' and photo is not null) then
    raise exception 'Partial update failed';
  end if;
  begin
    update public.account_settings set details = '{"age":false}';
    raise exception 'Invalid details accepted';
  exception when check_violation then null;
  end;
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-000000001002';
do $$
begin
  if exists (select from public.account_settings) then raise exception 'Unexpected visibility'; end if;
  update public.account_settings set details = '{}';
  if found then raise exception 'Unexpected update'; end if;
  begin
    insert into public.account_settings(user_id) values ('00000000-0000-4000-8000-000000001001');
    raise exception 'Unexpected insert';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
