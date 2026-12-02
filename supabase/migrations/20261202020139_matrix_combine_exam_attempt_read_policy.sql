-- Keep the same owner-or-admin visibility while consolidating two permissive
-- SELECT policies into one policy to reduce repeated RLS policy evaluation.
drop policy if exists exam_attempts_admin_read on public.exam_attempts;
drop policy if exists exam_attempts_read_own on public.exam_attempts;

create policy exam_attempts_read_owner_or_admin
on public.exam_attempts
for select
to authenticated
using (
  (select private.is_matrix_admin())
  or ((select auth.uid()) = user_id)
);
