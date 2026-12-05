-- Allow the trusted matrix-admin-members Edge Function to perform its
-- existing authenticated admin actions without granting writes to clients.
grant update on table public.profiles to service_role;
