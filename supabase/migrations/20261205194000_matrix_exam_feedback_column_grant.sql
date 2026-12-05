-- The exam Edge Function stores generated feedback after an attempt is submitted.
-- Grant only the required column update; do not grant broad UPDATE on student attempts.
grant update (ai_feedback) on table public.exam_attempts to service_role;
