-- Apply after the workspace and patient privacy migrations.
-- The existing 30–45 check accepts NULL. Existing check-ins retain their values.
-- Table grants and patient-only INSERT/UPDATE policies (USING and WITH CHECK
-- on auth.uid() = patient_id) also cover ai_review. No wider grants are needed.
alter table public.check_ins
  alter column temperature drop not null,
  add column if not exists ai_review jsonb;
