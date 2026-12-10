-- Restore the intended client-side read permissions for moderated exam discussions.
-- RLS policies continue to expose only approved public comments, a member's own
-- pending comments, and admin-visible moderation records.

grant select on table public.matrix_exam_post_comments to anon, authenticated;
grant select on table public.matrix_exam_post_comment_reactions to authenticated;
