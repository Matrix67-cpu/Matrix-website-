-- Index foreign-key columns used by admin source and student progress queries.
create index if not exists matrix_exam_draft_questions_source_id_idx
  on public.matrix_exam_draft_questions(source_id);
create index if not exists matrix_exam_drafts_created_by_idx
  on public.matrix_exam_drafts(created_by);
create index if not exists matrix_exam_jobs_draft_id_idx
  on public.matrix_exam_jobs(draft_id);
create index if not exists matrix_exam_jobs_source_id_idx
  on public.matrix_exam_jobs(source_id);
create index if not exists matrix_exam_progress_exam_id_idx
  on public.matrix_exam_progress(exam_id);
create index if not exists matrix_exam_sources_created_by_idx
  on public.matrix_exam_sources(created_by);
