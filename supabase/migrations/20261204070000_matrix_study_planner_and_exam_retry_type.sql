-- MATRIX study planner and retry-answer attempt type compatibility.
begin;
alter table public.exam_attempts
  drop constraint if exists exam_attempts_attempt_type_check;
alter table public.exam_attempts
  add constraint exam_attempts_attempt_type_check
  check (attempt_type = any (array['full'::text, 'wrong_questions'::text, 'wrong_retry'::text]));
create table if not exists public.matrix_study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  subject text not null default '' check (char_length(subject) <= 100),
  notes text not null default '' check (char_length(notes) <= 2000),
  due_date date,
  priority text not null default 'normal' check (priority = any (array['low'::text, 'normal'::text, 'high'::text])),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists matrix_study_tasks_user_due_idx on public.matrix_study_tasks(user_id, due_date asc nulls last, created_at desc);
create index if not exists matrix_study_tasks_user_status_idx on public.matrix_study_tasks(user_id, is_completed, due_date asc nulls last);
alter table public.matrix_study_tasks enable row level security;
revoke all on table public.matrix_study_tasks from public, anon, authenticated;
grant select, insert, update, delete on table public.matrix_study_tasks to authenticated;
drop policy if exists matrix_study_tasks_student_select_own on public.matrix_study_tasks;
create policy matrix_study_tasks_student_select_own on public.matrix_study_tasks for select to authenticated using ((select auth.uid()) = user_id and (select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student')));
drop policy if exists matrix_study_tasks_student_insert_own on public.matrix_study_tasks;
create policy matrix_study_tasks_student_insert_own on public.matrix_study_tasks for insert to authenticated with check ((select auth.uid()) = user_id and (select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student')));
drop policy if exists matrix_study_tasks_student_update_own on public.matrix_study_tasks;
create policy matrix_study_tasks_student_update_own on public.matrix_study_tasks for update to authenticated using ((select auth.uid()) = user_id and (select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student'))) with check ((select auth.uid()) = user_id and (select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student')));
drop policy if exists matrix_study_tasks_student_delete_own on public.matrix_study_tasks;
create policy matrix_study_tasks_student_delete_own on public.matrix_study_tasks for delete to authenticated using ((select auth.uid()) = user_id and (select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student')));
comment on table public.matrix_study_tasks is 'Private student-owned study planner tasks; each student can access only their own tasks.';
commit;