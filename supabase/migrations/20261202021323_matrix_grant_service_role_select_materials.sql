-- Allow the trusted matrix-exams Edge Function to read material metadata
-- for admin analytics without granting direct access to anonymous clients.
grant select on table public.materials to service_role;
