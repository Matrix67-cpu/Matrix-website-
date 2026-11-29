-- MATRIX support: harden the student history-clear RPC search path.
-- The live database function was updated and verified on 2026-11-29.
-- Keep this SQL in version control so the production schema change is documented.

create or replace function public.matrix_student_clear_history()
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  affected integer := 0;
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_user_id
      and p.role = 'student'
  ) then
    raise exception 'Student account required';
  end if;

  update public.matrix_support_threads
  set student_hidden_at = now()
  where user_id = v_user_id
    and deleted_at is null
    and student_hidden_at is null;

  get diagnostics affected = row_count;
  return affected;
end;
$function$;
