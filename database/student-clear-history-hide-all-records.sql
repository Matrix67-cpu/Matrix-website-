-- Student Clear History: hide every student-owned thread without deleting admin records.
create or replace function public.matrix_student_clear_history()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare affected integer := 0;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student') then
    raise exception 'Student account required';
  end if;
  update public.matrix_support_threads
  set student_hidden_at = now()
  where user_id = auth.uid() and deleted_at is null and student_hidden_at is null;
  get diagnostics affected = row_count;
  return affected;
end;
$$;
revoke all on function public.matrix_student_clear_history() from public;
grant execute on function public.matrix_student_clear_history() to authenticated;
revoke update (student_hidden_at) on table public.matrix_support_threads from authenticated;

drop policy if exists matrix_support_messages_read_owner_or_admin on public.matrix_support_messages;
create policy matrix_support_messages_read_owner_or_admin
on public.matrix_support_messages for select to authenticated
using (
  (select private.is_matrix_admin())
  or exists (
    select 1 from public.matrix_support_threads t
    where t.id = matrix_support_messages.thread_id
      and t.user_id = (select auth.uid())
      and t.deleted_at is null
      and t.student_hidden_at is null
  )
);
