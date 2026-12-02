-- Keep the existing visitor counter but make its SECURITY DEFINER RPC service-only.
begin;
revoke execute on function public.matrix_track_site_visit(uuid) from public, anon, authenticated;
grant execute on function public.matrix_track_site_visit(uuid) to service_role;
commit;
