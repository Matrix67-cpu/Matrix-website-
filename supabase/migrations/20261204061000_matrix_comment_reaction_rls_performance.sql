-- Evaluate identity and admin checks once per statement for comment-reaction deletes.
alter policy "Members remove own comment reactions"
  on public.matrix_exam_post_comment_reactions
  using (
    (select auth.uid()) = user_id
    or (select private.is_matrix_admin())
  );
