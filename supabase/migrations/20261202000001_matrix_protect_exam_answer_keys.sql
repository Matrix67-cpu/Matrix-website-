-- Apply only after the new MATRIX frontend is live and no longer selects exams.questions.
-- This staged rollout avoids breaking the currently deployed frontend.
begin;
revoke select on table public.exams from anon, authenticated;
grant select (id, title, subject, question_count, exam_type, html_path, html_url, html_assets, created_at)
  on table public.exams to anon, authenticated;
commit;
