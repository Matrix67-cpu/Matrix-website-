-- Private, per-author MATRIX AI replies for exam-post discussions.
create table if not exists public.matrix_exam_post_comment_ai_replies (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null unique references public.matrix_exam_post_comments(id) on delete cascade,
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  model text,
  created_at timestamptz not null default now()
);

create index if not exists matrix_exam_comment_ai_replies_recipient_idx
  on public.matrix_exam_post_comment_ai_replies (recipient_user_id, created_at desc);
alter table public.matrix_exam_post_comment_ai_replies enable row level security;
revoke all on public.matrix_exam_post_comment_ai_replies from anon, authenticated;
grant select on public.matrix_exam_post_comment_ai_replies to authenticated;
grant all on public.matrix_exam_post_comment_ai_replies to service_role;

drop policy if exists "Students read only their private MATRIX AI replies" on public.matrix_exam_post_comment_ai_replies;
create policy "Students read only their private MATRIX AI replies"
  on public.matrix_exam_post_comment_ai_replies
  for select
  to authenticated
  using (
    recipient_user_id = (select auth.uid())
    or (select private.is_matrix_admin())
  );

comment on table public.matrix_exam_post_comment_ai_replies is
  'Private AI replies visible only to the comment author and MATRIX administrators; never public discussion posts.';
