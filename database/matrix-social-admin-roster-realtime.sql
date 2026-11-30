-- Enable real-time updates when the Owner adds or removes a MATRIX Social administrator.
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_moderators') then
  alter publication supabase_realtime add table public.matrix_social_moderators;
 end if;
end $$;
