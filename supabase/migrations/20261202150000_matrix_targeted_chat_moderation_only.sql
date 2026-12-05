-- MATRIX: remove broad violation-count bans; only repeated spam and targeted abuse can trigger restrictions.

begin;

drop trigger if exists matrix_chat_violation_guard
  on public.matrix_chat_violations;

create or replace function private.register_matrix_chat_violation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  -- Only the category-specific trigger can create an automatic restriction.
  -- Off-topic discussions, including politics and religion, never create a ban.
  return new;
end;
$function$;

commit;
