-- Keep generated reviews bound to the original patient submission. The
-- recovery API verifies identity, role and ownership before writing a review.
begin;

revoke insert, update on public.check_ins from authenticated;
grant insert (patient_id, recorded_on, pain, temperature, notes, ai_review)
  on public.check_ins to authenticated;
grant update (recorded_on, pain, temperature, notes)
  on public.check_ins to authenticated;

-- Additional restrictions compose with the existing owner and role policies.
create policy "Only pending reviews on patient submissions"
  on public.check_ins as restrictive for insert to authenticated
  with check (
    ai_review is null or (
      jsonb_typeof(ai_review) = 'object'
      and ai_review ->> 'status' = 'pending'
      and ai_review ->> 'language' in ('en', 'ne', 'roman')
      and jsonb_typeof(ai_review -> 'details') = 'object'
      and ai_review - array['status', 'language', 'details'] = '{}'::jsonb
      and octet_length(ai_review::text) <= 16000
    )
  );

create policy "Keep reviewed submissions intact"
  on public.check_ins as restrictive for update to authenticated
  using (ai_review is null);

grant select (id, patient_id, created_at, ai_review), update (ai_review)
  on public.check_ins to service_role;

-- Expired requests cannot be accepted, declined or cancelled retroactively.
create policy "Only future visit decisions"
  on public.appointments as restrictive for update to authenticated
  using (starts_at > now());

commit;
