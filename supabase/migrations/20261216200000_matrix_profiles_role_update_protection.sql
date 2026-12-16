-- MATRIX Batch 1 (security): profile role-update protection as a real,
-- idempotent migration. Promoted from database/20261201_secure_matrix_member_presence.sql
-- so it is guaranteed to be part of the migration history.
--
-- Effect: authenticated users can update ONLY their own last_seen_at column.
-- They cannot change role (or any other column) through the client API,
-- which closes self-service privilege escalation. The app only reads
-- profiles.role from the client; admin changes go through service_role.
--
-- NOT applied automatically by the website deploy. Apply via Supabase
-- (SQL editor or `supabase db push`) after a backup.
-- Rollback: grant update on table public.profiles to authenticated;
--           drop policy if exists profiles_update_own_last_seen on public.profiles;

begin;

-- Row restriction: a user may only touch their own profile row.
drop policy if exists profiles_update_own_last_seen on public.profiles;
create policy profiles_update_own_last_seen
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Column restriction (the actual role protection): revoke blanket UPDATE,
-- then grant only the presence column back.
revoke update on table public.profiles from authenticated;
revoke update on table public.profiles from anon;
grant update (last_seen_at) on table public.profiles to authenticated;

-- Presence RPC must run as the caller, not the owner, when it exists.
do $$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'matrix_member_presence'
  ) then
    execute 'alter function public.matrix_member_presence() security invoker';
  end if;
end $$;

commit;
