-- Allow only trusted server-side Edge Functions to read visitor aggregates for the admin directory.
-- Keep direct client access blocked; RLS remains enabled with no public/authenticated policies.
grant select on table public.matrix_site_visitors to service_role;
