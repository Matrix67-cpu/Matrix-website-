-- Supporting indexes for MATRIX MEDIA author and reaction lookups.
create index if not exists matrix_social_posts_author_created_idx on public.matrix_social_posts(author_id,created_at desc);
create index if not exists matrix_social_post_comments_author_created_idx on public.matrix_social_post_comments(author_id,created_at desc);
create index if not exists matrix_social_post_reactions_user_post_idx on public.matrix_social_post_reactions(user_id,post_id);
