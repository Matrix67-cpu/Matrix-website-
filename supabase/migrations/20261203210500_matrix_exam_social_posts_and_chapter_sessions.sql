alter table public.exam_attempt_sessions add column if not exists chapter_key text not null default '';
drop index if exists public.exam_attempt_sessions_one_active_per_mode;
create unique index exam_attempt_sessions_one_active_per_mode on public.exam_attempt_sessions (exam_id,user_id,attempt_type,chapter_key) where status='active';

create table if not exists public.matrix_exam_post_reactions (
 id uuid primary key default gen_random_uuid(),
 exam_id uuid not null references public.exams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 reaction text not null default 'like' check (reaction in ('like','love','clap','fire')),
 created_at timestamptz not null default now(),
 unique(exam_id,user_id)
);
create index if not exists matrix_exam_post_reactions_exam_idx on public.matrix_exam_post_reactions(exam_id,created_at desc);
create table if not exists public.matrix_exam_post_comments (
 id uuid primary key default gen_random_uuid(),
 exam_id uuid not null references public.exams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 parent_id uuid references public.matrix_exam_post_comments(id) on delete cascade,
 body text not null check (char_length(btrim(body)) between 1 and 1200),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists matrix_exam_post_comments_exam_idx on public.matrix_exam_post_comments(exam_id,created_at desc);
create table if not exists public.matrix_exam_post_shares (
 id uuid primary key default gen_random_uuid(),
 exam_id uuid not null references public.exams(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(exam_id,user_id)
);
create index if not exists matrix_exam_post_shares_exam_idx on public.matrix_exam_post_shares(exam_id,created_at desc);

alter table public.matrix_exam_post_reactions enable row level security;
alter table public.matrix_exam_post_comments enable row level security;
alter table public.matrix_exam_post_shares enable row level security;

drop policy if exists "Public can read exam post reactions" on public.matrix_exam_post_reactions;
create policy "Public can read exam post reactions" on public.matrix_exam_post_reactions for select to anon,authenticated using(true);
drop policy if exists "Members create own exam post reactions" on public.matrix_exam_post_reactions;
create policy "Members create own exam post reactions" on public.matrix_exam_post_reactions for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "Members update own exam post reactions" on public.matrix_exam_post_reactions;
create policy "Members update own exam post reactions" on public.matrix_exam_post_reactions for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists "Members remove own exam post reactions" on public.matrix_exam_post_reactions;
create policy "Members remove own exam post reactions" on public.matrix_exam_post_reactions for delete to authenticated using(auth.uid()=user_id);

drop policy if exists "Public can read exam post comments" on public.matrix_exam_post_comments;
create policy "Public can read exam post comments" on public.matrix_exam_post_comments for select to anon,authenticated using(true);
drop policy if exists "Members create own exam post comments" on public.matrix_exam_post_comments;
create policy "Members create own exam post comments" on public.matrix_exam_post_comments for insert to authenticated with check(auth.uid()=user_id);
drop policy if exists "Members update own exam post comments" on public.matrix_exam_post_comments;
create policy "Members update own exam post comments" on public.matrix_exam_post_comments for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists "Members remove own exam post comments" on public.matrix_exam_post_comments;
create policy "Members remove own exam post comments" on public.matrix_exam_post_comments for delete to authenticated using(auth.uid()=user_id);

drop policy if exists "Public can read exam post shares" on public.matrix_exam_post_shares;
create policy "Public can read exam post shares" on public.matrix_exam_post_shares for select to anon,authenticated using(true);
drop policy if exists "Members create own exam post shares" on public.matrix_exam_post_shares;
create policy "Members create own exam post shares" on public.matrix_exam_post_shares for insert to authenticated with check(auth.uid()=user_id);

grant select on public.matrix_exam_post_reactions,public.matrix_exam_post_comments,public.matrix_exam_post_shares to anon,authenticated;
grant insert,update,delete on public.matrix_exam_post_reactions to authenticated;
grant insert,update,delete on public.matrix_exam_post_comments to authenticated;
grant insert on public.matrix_exam_post_shares to authenticated;
