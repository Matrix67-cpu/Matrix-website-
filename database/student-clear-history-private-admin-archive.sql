-- Student Clear History is a student-side privacy action, not an admin archive/delete action.
alter table public.matrix_support_threads
  add column if not exists student_hidden_at timestamptz;

drop policy if exists matrix_support_threads_read_owner_or_admin on public.matrix_support_threads;

create policy matrix_support_threads_read_owner_or_admin
on public.matrix_support_threads
for select
to authenticated
using (
  (
    (select auth.uid()) = user_id
    and deleted_at is null
    and student_hidden_at is null
  )
  or (select private.is_matrix_admin())
);

create index if not exists idx_matrix_support_threads_student_visible
on public.matrix_support_threads (user_id, created_at desc)
where deleted_at is null and student_hidden_at is null;
