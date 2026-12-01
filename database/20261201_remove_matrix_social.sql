-- Retire MATRIX Social completely while preserving core MATRIX accounts and learning data.
-- Intentionally remove only Social-owned tables, routines, realtime publication entries and storage.

begin;

delete from storage.objects where bucket_id in ('matrix-social-files','matrix-social-profiles');
delete from storage.buckets where id in ('matrix-social-files','matrix-social-profiles');

do $$
declare r record;
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime') then
    for r in select schemaname, tablename from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and (tablename like 'matrix_social_%' or tablename='matrix_media_channels')
    loop execute format('alter publication supabase_realtime drop table %I.%I', r.schemaname, r.tablename); end loop;
  end if;
end $$;

do $$
declare r record;
begin
  for r in select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as args, p.prokind from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.prokind in ('f','p') and n.nspname in ('public','private') and (p.proname like 'matrix_social_%' or p.proname='is_matrix_social_moderator')
  loop execute format('drop %s if exists %I.%I(%s) cascade',case when r.prokind='p' then 'procedure' else 'function' end,r.nspname,r.proname,r.args); end loop;
end $$;

do $$
declare r record;
begin
  for r in select schemaname, tablename from pg_tables where schemaname='public' and (tablename like 'matrix_social_%' or tablename='matrix_media_channels')
  loop execute format('drop table if exists %I.%I cascade',r.schemaname,r.tablename); end loop;
end $$;

update auth.users set raw_user_meta_data=coalesce(raw_user_meta_data,'{}'::jsonb)-'matrix_username' where coalesce(raw_user_meta_data,'{}'::jsonb) ? 'matrix_username';
commit;
