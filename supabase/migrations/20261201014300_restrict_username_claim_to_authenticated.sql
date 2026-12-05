-- Username claims are only valid after a user has authenticated.
-- The function itself checks auth.uid(), and the browser calls it from
-- authenticated onboarding/profile flows. Do not expose this SECURITY DEFINER
-- RPC to anonymous callers.
revoke execute on function public.matrix_social_claim_username(text) from anon;
grant execute on function public.matrix_social_claim_username(text) to authenticated;
