-- The group directory is already readable through authenticated SELECT + RLS.
-- Use SECURITY INVOKER so this public RPC does not run with elevated privileges.
ALTER FUNCTION public.matrix_social_list_groups() SECURITY INVOKER;
