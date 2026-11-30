create table if not exists public.matrix_social_post_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.matrix_social_posts(id) on delete cascade,
  uploader_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null default 'application/octet-stream',
  file_size bigint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.matrix_social_post_attachments enable row level security;
grant select, insert, delete on public.matrix_social_post_attachments to authenticated;
drop policy if exists matrix_social_post_attachments_read on public.matrix_social_post_attachments;
create policy matrix_social_post_attachments_read on public.matrix_social_post_attachments
for select to authenticated using (
  exists(select 1 from public.matrix_social_posts p where p.id=post_id and p.deleted_at is null)
);
drop policy if exists matrix_social_post_attachments_insert_admin on public.matrix_social_post_attachments;
create policy matrix_social_post_attachments_insert_admin on public.matrix_social_post_attachments
for insert to authenticated with check (
  uploader_id=(select auth.uid())
  and (select private.is_matrix_social_moderator())
  and exists(select 1 from public.matrix_social_posts p where p.id=post_id and p.author_id=(select auth.uid()) and p.deleted_at is null)
);
drop policy if exists matrix_social_post_attachments_delete_admin on public.matrix_social_post_attachments;
create policy matrix_social_post_attachments_delete_admin on public.matrix_social_post_attachments
for delete to authenticated using ((select private.is_matrix_social_moderator()));

drop policy if exists matrix_social_post_storage_read on storage.objects;
create policy matrix_social_post_storage_read on storage.objects
for select to authenticated using (
  bucket_id='matrix-social-files' and (storage.foldername(name))[1]='posts'
);
drop policy if exists matrix_social_post_storage_upload on storage.objects;
create policy matrix_social_post_storage_upload on storage.objects
for insert to authenticated with check (
  bucket_id='matrix-social-files'
  and (storage.foldername(name))[1]='posts'
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and (select private.is_matrix_social_moderator())
);
drop policy if exists matrix_social_post_storage_delete on storage.objects;
create policy matrix_social_post_storage_delete on storage.objects
for delete to authenticated using (
  bucket_id='matrix-social-files'
  and (storage.foldername(name))[1]='posts'
  and (select private.is_matrix_social_moderator())
);