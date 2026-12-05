-- Speed up the full-attempt count used for per-exam maximum-attempt enforcement.
-- A partial index avoids indexing retry attempts that are excluded from this count.
create index if not exists exam_attempts_full_exam_user_count_idx
  on public.exam_attempts (exam_id, user_id)
  where attempt_type = 'full';
