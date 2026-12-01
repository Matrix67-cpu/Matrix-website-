-- Retire MATRIX Social. Preserve core MATRIX auth, profiles, content, and visitor/admin controls.
-- Storage objects are not deleted with direct SQL because Supabase requires the Storage API
-- to remove physical objects. Both Social buckets are private and all Social object policies
-- are removed, so the remaining objects are not publicly or authenticated-user accessible.

begin;

drop policy if exists "matrix_media_channel_image_delete" on storage.objects;
drop policy if exists "matrix_media_channel_image_read" on storage.objects;
drop policy if exists "matrix_media_channel_image_upload" on storage.objects;
drop policy if exists "matrix_social_post_storage_delete" on storage.objects;
drop policy if exists "matrix_social_post_storage_read" on storage.objects;
drop policy if exists "matrix_social_post_storage_upload" on storage.objects;
drop policy if exists "matrix_social_profile_media_delete_own" on storage.objects;
drop policy if exists "matrix_social_profile_media_insert_own" on storage.objects;
drop policy if exists "matrix_social_profile_media_public_read" on storage.objects;
drop policy if exists "matrix_social_profile_media_update_own" on storage.objects;
drop policy if exists "matrix_social_storage_delete" on storage.objects;
drop policy if exists "matrix_social_storage_read" on storage.objects;
drop policy if exists "matrix_social_storage_upload" on storage.objects;

update storage.buckets set public=false where id in ('matrix-social-files','matrix-social-profiles');

do $$
declare r record;
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime') then
    for r in select schemaname, tablename from pg_publication_tables
      where pubname='supabase_realtime' and schemaname='public'
        and (tablename like 'matrix_social_%' or tablename='matrix_media_channels')
    loop
      execute format('alter publication supabase_realtime drop table %I.%I', r.schemaname, r.tablename);
    end loop;
  end if;
end $$;

do $$
declare r record;
begin
  for r in select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as args, p.prokind
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where p.prokind in ('f','p') and n.nspname in ('public','private')
      and (p.proname like 'matrix_social_%' or p.proname='is_matrix_social_moderator')
  loop
    execute format('drop %s if exists %I.%I(%s) cascade',
      case when r.prokind='p' then 'procedure' else 'function' end,
      r.nspname, r.proname, r.args);
  end loop;
end $$;

do $$
declare r record;
begin
  for r in select schemaname, tablename from pg_tables
    where schemaname='public' and (tablename like 'matrix_social_%' or tablename='matrix_media_channels')
  loop
    execute format('drop table if exists %I.%I cascade', r.schemaname, r.tablename);
  end loop;
end $$;

update auth.users
set raw_user_meta_data=coalesce(raw_user_meta_data,'{}'::jsonb)-'matrix_username'
where coalesce(raw_user_meta_data,'{}'::jsonb) ? 'matrix_username';

commit;
