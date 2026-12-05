create index if not exists idx_exam_attempt_sessions_source_attempt_id
  on public.exam_attempt_sessions (source_attempt_id);

create index if not exists idx_matrix_material_post_drafts_created_by
  on public.matrix_material_post_drafts (created_by);

create index if not exists idx_matrix_material_post_drafts_published_material_id
  on public.matrix_material_post_drafts (published_material_id);
