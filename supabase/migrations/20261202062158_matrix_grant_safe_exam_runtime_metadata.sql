-- Allow public clients to read only non-sensitive runtime settings for published exam cards.
-- The questions JSON (including answer keys), ownership fields, and all other columns remain private.
grant select (
  duration_minutes,
  max_attempts,
  exam_mode,
  show_answers,
  show_explanations,
  show_results_immediately,
  allow_wrong_retry,
  published
) on table public.exams to anon, authenticated;
