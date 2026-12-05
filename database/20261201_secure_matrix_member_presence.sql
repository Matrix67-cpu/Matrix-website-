-- Tighten the member-presence RPC without changing its public behavior.
-- Authenticated users can update only their own last_seen_at column; RLS
-- continues to restrict the row to auth.uid().

begin;

drop policy if exists profiles_update_own_last_seen on public.profiles;
create policy profiles_update_own_last_seen
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke update on table public.profiles from authenticated;
grant update (last_seen_at) on table public.profiles to authenticated;

alter function public.matrix_member_presence() security invoker;

commit;
