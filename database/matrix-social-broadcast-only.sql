do $body$
begin
 if exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_messages') then
  alter publication supabase_realtime drop table public.matrix_social_messages;
 end if;
 if exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_dm_messages') then
  alter publication supabase_realtime drop table public.matrix_social_dm_messages;
 end if;
end
$body$;
