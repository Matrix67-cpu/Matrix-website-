-- Allow MATRIX interactive exams with up to 2,000 questions.
begin;
alter table public.exams drop constraint if exists exams_question_count_check;
alter table public.exams drop constraint if exists exams_question_count_matrix_limit_check;
alter table public.exams
  add constraint exams_question_count_matrix_limit_check
  check (question_count >= 0 and question_count <= 2000);
commit;
