begin;

-- Single-row partial upserts keep unrelated fields intact. Never join this
-- table into the public doctor directory or shared patient projections.
create table public.account_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}' check (
    jsonb_typeof(preferences) = 'object' and octet_length(preferences::text) <= 4096
  ),
  details jsonb not null default '{}' check (
    jsonb_typeof(details) = 'object' and octet_length(details::text) <= 8192
    and details - array['nickname','language','blood','birth','age','height','weight'] = '{}'::jsonb
    and not jsonb_path_exists(details, '$.* ? (@.type() != "string")')
  ),
  -- 2 MiB image after decoding. Read only when rendering a private avatar.
  photo text check (
    split_part(photo, ',', 1) in ('data:image/jpeg;base64','data:image/png;base64','data:image/webp;base64')
    and length(photo) <= 2796230
    and length(decode(substr(photo, strpos(photo, ',') + 1), 'base64')) between 1 and 2097152
  )
);
alter table public.account_settings enable row level security;
revoke all on public.account_settings from public, anon, authenticated;
grant select, insert, update on public.account_settings to authenticated;
create policy "Own account settings" on public.account_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
commit;
