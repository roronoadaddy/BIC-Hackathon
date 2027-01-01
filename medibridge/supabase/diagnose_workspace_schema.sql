-- Read-only diagnostic for a partially applied workspace schema migration.
-- Run this in the Supabase SQL Editor before retrying the migration.
-- It reports the expected tables, columns, RLS state, policies, indexes,
-- and triggers without reading patient or account data.

with expected(name) as (
  values
    ('profiles'),
    ('doctors'),
    ('doctor_availability'),
    ('appointments'),
    ('account_settings'),
    ('appointment_intakes'),
    ('emergency_requests'),
    ('check_ins')
)
select
  e.name,
  to_regclass(format('public.%I', e.name)) as relation,
  coalesce((
    select jsonb_agg(a.attname order by a.attnum)
    from pg_attribute a
    where a.attrelid = to_regclass(format('public.%I', e.name))
      and a.attnum > 0
      and not a.attisdropped
  ), '[]'::jsonb) as columns,
  (
    select c.relrowsecurity
    from pg_class c
    where c.oid = to_regclass(format('public.%I', e.name))
  ) as rls_enabled,
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'name', p.policyname,
      'command', p.cmd,
      'roles', p.roles
    ) order by p.policyname)
    from pg_policies p
    where p.schemaname = 'public'
      and p.tablename = e.name
  ), '[]'::jsonb) as policies,
  coalesce((
    select jsonb_agg(i.indexname order by i.indexname)
    from pg_indexes i
    where i.schemaname = 'public'
      and i.tablename = e.name
  ), '[]'::jsonb) as indexes,
  coalesce((
    select jsonb_agg(t.trigger_name order by t.trigger_name)
    from information_schema.triggers t
    where t.event_object_schema = 'public'
      and t.event_object_table = e.name
  ), '[]'::jsonb) as triggers
from expected e
order by e.name;
