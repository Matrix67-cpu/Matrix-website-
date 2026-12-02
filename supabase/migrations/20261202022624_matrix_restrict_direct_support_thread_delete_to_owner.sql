-- Permanent support-thread deletion must use the owner-checked SECURITY DEFINER RPC.
-- Revoke direct table deletion so secondary admins cannot bypass that owner check.
begin;
revoke delete on table public.matrix_support_threads from authenticated;
drop policy if exists matrix_support_threads_delete_admin on public.matrix_support_threads;
commit;
