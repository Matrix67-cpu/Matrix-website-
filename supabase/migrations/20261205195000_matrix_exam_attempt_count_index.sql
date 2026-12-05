-- Speed up the per-student, per-exam full-attempt count used for max-attempt enforcement.
create index if not exists exam_attempts_exam_user_type_idx
  on public.exam_attempts (exam_id, user_id, attempt_type);
