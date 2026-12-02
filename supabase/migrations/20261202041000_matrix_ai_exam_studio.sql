-- MATRIX AI Exams: private source ingestion, reviewable drafts, and question provenance.
begin;

create table if not exists public.matrix_exam_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 240),
  subject text not null check (char_length(subject) between 1 and 180),
  source_type text not null check (source_type in ('text','file','url')),
  original_file_name text,
  mime_type text,
  byte_size bigint check (byte_size is null or byte_size >= 0),
  source_url text,
  storage_path text,
  content_kind text not null default 'unknown'
    check (content_kind in ('unknown','exam','learning_material','mixed')),
  processing_status text not null default 'uploaded'
    check (processing_status in ('uploaded','queued','processing','needs_review','ready','failed')),
  detected_language text,
  chunk_count integer not null default 0 check (chunk_count >= 0),
  processed_chunk_count integer not null default 0 check (processed_chunk_count >= 0),
  source_sha256 text,
  report jsonb not null default '{}'::jsonb check (jsonb_typeof(report) = 'object'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.matrix_exam_source_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.matrix_exam_sources(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null check (char_length(content) between 1 and 100000),
  source_location jsonb not null default '{}'::jsonb check (jsonb_typeof(source_location) = 'object'),
  content_sha256 text not null,
  status text not null default 'pending' check (status in ('pending','processing','processed','failed')),
  analysis jsonb not null default '{}'::jsonb check (jsonb_typeof(analysis) = 'object'),
  last_error text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (source_id, chunk_index)
);

create table if not exists public.matrix_exam_drafts (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null unique references public.matrix_exam_sources(id) on delete cascade,
  title text not null,
  subject text not null,
  status text not null default 'draft'
    check (status in ('draft','processing','needs_review','approved','published','rejected','failed')),
  content_kind text not null default 'unknown'
    check (content_kind in ('unknown','exam','learning_material','mixed')),
  detected_language text,
  chapters jsonb not null default '[]'::jsonb check (jsonb_typeof(chapters) = 'array'),
  report jsonb not null default '{}'::jsonb check (jsonb_typeof(report) = 'object'),
  published_exam_ids jsonb not null default '[]'::jsonb check (jsonb_typeof(published_exam_ids) = 'array'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.matrix_exam_draft_questions (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.matrix_exam_drafts(id) on delete cascade,
  source_id uuid not null references public.matrix_exam_sources(id) on delete cascade,
  chapter_key text not null,
  chapter_title text not null,
  sort_order integer not null default 0 check (sort_order >= 0),
  question text not null check (char_length(question) between 1 and 12000),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) >= 2),
  answer_index integer,
  explanation text not null default '',
  question_type text not null default 'multiple_choice'
    check (question_type in ('true_false','multiple_choice','other')),
  learning_objective text not null default '',
  cognitive_level text not null default 'unknown'
    check (cognitive_level in ('remembering','understanding','discrimination','application','analysis','unknown')),
  origin text not null check (origin in ('original','generated','manual')),
  source_location jsonb not null default '{}'::jsonb check (jsonb_typeof(source_location) = 'object'),
  source_excerpt text not null default '',
  review_status text not null default 'needs_review'
    check (review_status in ('needs_review','approved','rejected')),
  quality_flags jsonb not null default '[]'::jsonb check (jsonb_typeof(quality_flags) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matrix_exam_draft_answer_index_valid
    check (answer_index is null or (answer_index >= 0 and answer_index < jsonb_array_length(options)))
);

create table if not exists public.matrix_exam_jobs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.matrix_exam_sources(id) on delete cascade,
  draft_id uuid references public.matrix_exam_drafts(id) on delete cascade,
  job_type text not null check (job_type in ('analyze','generate','publish')),
  status text not null default 'queued' check (status in ('queued','processing','completed','failed','cancelled')),
  current_step text not null default 'queued',
  progress integer not null default 0 check (progress between 0 and 100),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz
);

alter table public.exams
  add column if not exists duration_minutes integer
    check (duration_minutes is null or duration_minutes between 1 and 600),
  add column if not exists max_attempts integer
    check (max_attempts is null or max_attempts between 1 and 100),
  add column if not exists exam_mode text not null default 'practice'
    check (exam_mode in ('practice','official')),
  add column if not exists show_answers boolean not null default true,
  add column if not exists show_explanations boolean not null default true,
  add column if not exists show_results_immediately boolean not null default true,
  add column if not exists allow_wrong_retry boolean not null default true,
  add column if not exists published boolean not null default true;

alter table public.exam_attempts
  add column if not exists attempt_type text not null default 'full'
    check (attempt_type in ('full','wrong_questions')),
  add column if not exists question_indices jsonb not null default '[]'::jsonb
    check (jsonb_typeof(question_indices) = 'array');

create table if not exists public.matrix_exam_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_id uuid not null references public.exams(id) on delete cascade,
  attempt_type text not null default 'full' check (attempt_type in ('full','wrong_questions')),
  question_indices jsonb not null default '[]'::jsonb check (jsonb_typeof(question_indices) = 'array'),
  answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  current_index integer not null default 0 check (current_index >= 0),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, exam_id, attempt_type),
  check (jsonb_array_length(question_indices) = jsonb_array_length(answers)),
  check (current_index <= jsonb_array_length(answers))
);

alter table public.matrix_exam_progress enable row level security;
revoke all on public.matrix_exam_progress from public, anon, authenticated;
grant all on public.matrix_exam_progress to service_role;
create index if not exists matrix_exam_progress_user_exam_idx
  on public.matrix_exam_progress(user_id, exam_id, updated_at desc);

create index if not exists matrix_exam_sources_created_idx
  on public.matrix_exam_sources(created_at desc);
create index if not exists matrix_exam_sources_status_idx
  on public.matrix_exam_sources(processing_status, updated_at desc);
create index if not exists matrix_exam_chunks_pending_idx
  on public.matrix_exam_source_chunks(source_id, status, chunk_index);
create index if not exists matrix_exam_drafts_status_idx
  on public.matrix_exam_drafts(status, updated_at desc);
create index if not exists matrix_exam_draft_questions_review_idx
  on public.matrix_exam_draft_questions(draft_id, chapter_key, review_status, sort_order);
create index if not exists matrix_exam_jobs_status_idx
  on public.matrix_exam_jobs(status, created_at);

alter table public.matrix_exam_sources enable row level security;
alter table public.matrix_exam_source_chunks enable row level security;
alter table public.matrix_exam_drafts enable row level security;
alter table public.matrix_exam_draft_questions enable row level security;
alter table public.matrix_exam_jobs enable row level security;

revoke all on public.matrix_exam_sources, public.matrix_exam_source_chunks,
  public.matrix_exam_drafts, public.matrix_exam_draft_questions, public.matrix_exam_jobs
  from public, anon, authenticated;
grant select, insert, update, delete on public.matrix_exam_sources,
  public.matrix_exam_source_chunks, public.matrix_exam_drafts,
  public.matrix_exam_draft_questions, public.matrix_exam_jobs to service_role;

insert into storage.buckets (id, name, public, file_size_limit)
values ('matrix-exam-sources', 'matrix-exam-sources', false, 52428800)
on conflict (id) do update
set public = false,
    file_size_limit = 52428800;

drop policy if exists matrix_exam_sources_admin_select on storage.objects;
create policy matrix_exam_sources_admin_select
on storage.objects for select to authenticated
using (bucket_id = 'matrix-exam-sources' and (select private.is_matrix_admin()));

drop policy if exists matrix_exam_sources_admin_insert on storage.objects;
create policy matrix_exam_sources_admin_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'matrix-exam-sources' and (select private.is_matrix_admin()));

drop policy if exists matrix_exam_sources_admin_update on storage.objects;
create policy matrix_exam_sources_admin_update
on storage.objects for update to authenticated
using (bucket_id = 'matrix-exam-sources' and (select private.is_matrix_admin()))
with check (bucket_id = 'matrix-exam-sources' and (select private.is_matrix_admin()));

drop policy if exists matrix_exam_sources_admin_delete on storage.objects;
create policy matrix_exam_sources_admin_delete
on storage.objects for delete to authenticated
using (bucket_id = 'matrix-exam-sources' and (select private.is_matrix_admin()));

commit;
