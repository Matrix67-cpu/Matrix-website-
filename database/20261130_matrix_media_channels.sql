-- MATRIX MEDIA channels: additive, reversible, and preserving existing content.
begin;

create table if not exists public.matrix_media_channels (
  id uuid primary key,
  slug text not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  image_path text,
  is_primary boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create unique index if not exists matrix_media_single_primary_channel
  on public.matrix_media_channels(is_primary) where is_primary = true;

insert into public.matrix_media_channels
  (id, slug, name, description, is_primary)
values
  ('00000000-0000-4000-8000-000000000001',
   'matrix-channel',
   'MATRIX Channel',
   'القناة الرئيسية الرسمية لمحتوى MATRIX وإعلاناته وموارده.',
   true)
on conflict (id) do nothing;

alter table public.matrix_social_posts
  add column if not exists channel_id uuid;

update public.matrix_social_posts
set channel_id = '00000000-0000-4000-8000-000000000001'
where channel_id is null;

alter table public.matrix_social_posts
  alter column channel_id set default '00000000-0000-4000-8000-000000000001',
  alter column channel_id set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'matrix_social_posts_channel_id_fkey'
      and conrelid = 'public.matrix_social_posts'::regclass
  ) then
    alter table public.matrix_social_posts
      add constraint matrix_social_posts_channel_id_fkey
      foreign key (channel_id) references public.matrix_media_channels(id)
      on delete restrict;
  end if;
end $$;

create index if not exists matrix_media_channels_created_by_idx
  on public.matrix_media_channels(created_by) where created_by is not null;

create index if not exists matrix_social_post_attachments_post_id_idx
  on public.matrix_social_post_attachments(post_id);

create index if not exists matrix_social_post_attachments_uploader_id_idx
  on public.matrix_social_post_attachments(uploader_id);

create index if not exists matrix_social_posts_channel_feed_idx
  on public.matrix_social_posts(channel_id, is_pinned desc, created_at desc)
  where deleted_at is null;

alter table public.matrix_media_channels enable row level security;
grant select, insert on public.matrix_media_channels to authenticated;
grant update (slug, name, description, image_path, updated_at, archived_at)
  on public.matrix_media_channels to authenticated;

drop policy if exists matrix_media_channels_read on public.matrix_media_channels;
create policy matrix_media_channels_read
  on public.matrix_media_channels for select to authenticated
  using (archived_at is null);

drop policy if exists matrix_media_channels_create on public.matrix_media_channels;
create policy matrix_media_channels_create
  on public.matrix_media_channels for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.is_matrix_social_moderator())
    and is_primary = false
    and archived_at is null
  );

drop policy if exists matrix_media_channels_update on public.matrix_media_channels;
create policy matrix_media_channels_update
  on public.matrix_media_channels for update to authenticated
  using ((select private.is_matrix_social_moderator()))
  with check ((select private.is_matrix_social_moderator()));

drop policy if exists matrix_social_posts_read on public.matrix_social_posts;
create policy matrix_social_posts_read
  on public.matrix_social_posts for select to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.matrix_media_channels c
      where c.id = channel_id and c.archived_at is null
    )
  );

drop policy if exists matrix_social_posts_read on public.matrix_social_posts;
create policy matrix_social_posts_read
  on public.matrix_social_posts for select to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.matrix_media_channels c
      where c.id = channel_id and c.archived_at is null
    )
  );

drop policy if exists matrix_social_post_comments_read on public.matrix_social_post_comments;
create policy matrix_social_post_comments_read
  on public.matrix_social_post_comments for select to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.matrix_social_posts p
      join public.matrix_media_channels c on c.id = p.channel_id
      where p.id = post_id and p.deleted_at is null and c.archived_at is null
    )
  );

drop policy if exists matrix_social_post_reactions_read on public.matrix_social_post_reactions;
create policy matrix_social_post_reactions_read
  on public.matrix_social_post_reactions for select to authenticated
  using (
    exists (
      select 1 from public.matrix_social_posts p
      join public.matrix_media_channels c on c.id = p.channel_id
      where p.id = post_id and p.deleted_at is null and c.archived_at is null
    )
  );

drop policy if exists matrix_social_posts_publish on public.matrix_social_posts;
create policy matrix_social_posts_publish
  on public.matrix_social_posts for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select private.is_matrix_social_moderator())
    and exists (
      select 1 from public.matrix_media_channels c
      where c.id = channel_id and c.archived_at is null
    )
  );

drop policy if exists matrix_social_posts_update on public.matrix_social_posts;
create policy matrix_social_posts_update
  on public.matrix_social_posts for update to authenticated
  using ((select private.is_matrix_social_moderator()))
  with check (
    (select private.is_matrix_social_moderator())
    and exists (
      select 1 from public.matrix_media_channels c
      where c.id = channel_id and c.archived_at is null
    )
  );

drop policy if exists matrix_media_channel_image_read on storage.objects;
create policy matrix_media_channel_image_read
  on storage.objects for select to authenticated
  using (
    bucket_id = 'matrix-social-files'
    and (storage.foldername(name))[1] = 'channels'
  );

drop policy if exists matrix_media_channel_image_upload on storage.objects;
create policy matrix_media_channel_image_upload
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'matrix-social-files'
    and (storage.foldername(name))[1] = 'channels'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and (select private.is_matrix_social_moderator())
  );

drop policy if exists matrix_media_channel_image_delete on storage.objects;
create policy matrix_media_channel_image_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'matrix-social-files'
    and (storage.foldername(name))[1] = 'channels'
    and (select private.is_matrix_social_moderator())
  );

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'matrix_media_channels'
  ) then
    alter publication supabase_realtime add table public.matrix_media_channels;
  end if;
end $$;

commit;
