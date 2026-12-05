-- Allow the trusted matrix-exams Edge Function to read material metadata for admin analytics.
-- This does not grant table access to anon or authenticated clients.
grant select on table public.materials to service_role;
