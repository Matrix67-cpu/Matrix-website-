-- MATRIX secure interactive exam delivery and student attempt history.
begin;
alter table public.exams add column if not exists question_count integer not null default 0 check (question_count >= 0 and question_count <= 500);
update public.exams set question_count = jsonb_array_length(coalesce(questions, '[]'::jsonb)) where question_count = 0 and jsonb_typeof(coalesce(questions, '[]'::jsonb)) = 'array';
-- Remove broad table-level SELECT, then expose only safe metadata columns.
revoke select on table public.exams from anon, authenticated;
grant select (id, title, subject, question_count, exam_type, html_path, html_url, html_assets, created_at)
  on table public.exams to anon, authenticated;
grant select on table public.exams to service_role;
create table if not exists public.exam_attempts (
 id uuid primary key default gen_random_uuid(),
 exam_id uuid not null references public.exams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 correct_count integer not null check (correct_count >= 0),
 total_questions integer not null check (total_questions > 0),
 percentage numeric(5,2) not null check (percentage >= 0 and percentage <= 100),
 answers jsonb not null check (jsonb_typeof(answers) = 'array'),
 duration_seconds integer not null default 0 check (duration_seconds >= 0 and duration_seconds <= 86400),
 submitted_at timestamptz not null default now(),
 constraint exam_attempts_score_within_total check (correct_count <= total_questions)
);
create index if not exists exam_attempts_user_submitted_idx on public.exam_attempts(user_id, submitted_at desc);
create index if not exists exam_attempts_exam_submitted_idx on public.exam_attempts(exam_id, submitted_at desc);
alter table public.exam_attempts enable row level security;
revoke all on table public.exam_attempts from public, anon, authenticated;
grant select on table public.exam_attempts to authenticated;
grant select, insert on table public.exam_attempts to service_role;
drop policy if exists exam_attempts_read_own on public.exam_attempts;
create policy exam_attempts_read_own on public.exam_attempts for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists exam_attempts_admin_read on public.exam_attempts;
create policy exam_attempts_admin_read on public.exam_attempts for select to authenticated using ((select private.is_matrix_admin()));
commit;
