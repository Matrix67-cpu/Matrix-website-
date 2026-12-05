-- Cover the seven foreign-key paths identified by Supabase's performance advisor.
-- These indexes do not alter rows, constraints, RLS, or application permissions.

create index if not exists matrix_exam_comment_bans_created_by_idx
  on public.matrix_exam_comment_bans (created_by);

create index if not exists matrix_exam_comment_moderation_log_comment_id_idx
  on public.matrix_exam_comment_moderation_log (comment_id);

create index if not exists matrix_exam_post_comment_reactions_user_id_idx
  on public.matrix_exam_post_comment_reactions (user_id);

create index if not exists matrix_exam_post_comments_parent_id_idx
  on public.matrix_exam_post_comments (parent_id);

create index if not exists matrix_exam_post_comments_user_id_idx
  on public.matrix_exam_post_comments (user_id);

create index if not exists matrix_exam_post_reactions_user_id_idx
  on public.matrix_exam_post_reactions (user_id);

create index if not exists matrix_exam_post_shares_user_id_idx
  on public.matrix_exam_post_shares (user_id);
