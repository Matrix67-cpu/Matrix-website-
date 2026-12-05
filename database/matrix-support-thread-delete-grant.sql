-- Allow authenticated requests to reach the existing owner-only DELETE RLS policy.
-- The matrix_support_threads_delete_admin policy continues to restrict this to the primary MATRIX owner.
grant delete on table public.matrix_support_threads to authenticated;
