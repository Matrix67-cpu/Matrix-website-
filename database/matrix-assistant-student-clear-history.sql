-- MATRIX: allow students to clear their normal assistant history safely.
-- This is a soft archive: messages remain available to administrators in the trash.
-- Open support tickets (status != 'conversation') are intentionally preserved.

revoke update on table public.matrix_support_threads from authenticated;
grant update (status, deleted_at) on table public.matrix_support_threads to authenticated;

drop policy if exists matrix_support_threads_update_admin on public.matrix_support_threads;
drop policy if exists matrix_support_threads_update_admin_only on public.matrix_support_threads;
drop policy if exists matrix_support_threads_update_student_status on public.matrix_support_threads;
drop policy if exists matrix_support_threads_archive_student on public.matrix_support_threads;

create policy matrix_support_threads_update_admin_only
on public.matrix_support_threads
for update to authenticated
using ((select private.is_matrix_admin()))
with check ((select private.is_matrix_admin()));

create policy matrix_support_threads_update_student_status
on public.matrix_support_threads
for update to authenticated
using (
  user_id = (select auth.uid())
  and status = 'conversation'
  and deleted_at is null
)
with check (
  user_id = (select auth.uid())
  and status in ('conversation','pending')
  and deleted_at is null
);

create policy matrix_support_threads_archive_student
on public.matrix_support_threads
for update to authenticated
using (
  user_id = (select auth.uid())
  and status = 'conversation'
  and deleted_at is null
)
with check (
  user_id = (select auth.uid())
  and status = 'conversation'
  and deleted_at is not null
);
