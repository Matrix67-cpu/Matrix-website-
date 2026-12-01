-- Allow the public username-claim RPC to return a safe auth_required response
-- even when a browser has not attached its authenticated JWT yet.
-- The private implementation independently checks auth.uid() before writing.
create or replace function public.matrix_social_claim_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    return jsonb_build_object('ok', false, 'code', 'auth_required');
  end if;
  return private.matrix_social_claim_username(p_username);
end;
$function$;

revoke all on function public.matrix_social_claim_username(text) from public;
grant execute on function public.matrix_social_claim_username(text) to anon, authenticated;
