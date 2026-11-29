-- Enable realtime updates for the authenticated MATRIX MEDIA feed.
do $$
begin
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_posts') then
    alter publication supabase_realtime add table public.matrix_social_posts;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_post_comments') then
    alter publication supabase_realtime add table public.matrix_social_post_comments;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_post_reactions') then
    alter publication supabase_realtime add table public.matrix_social_post_reactions;
  end if;
end $$;
