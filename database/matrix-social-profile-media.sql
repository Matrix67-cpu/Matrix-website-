-- MATRIX Social profile avatar and cover image storage
-- Applied to the live Supabase project on 2026-11-30.

alter table public.matrix_social_profiles
  add column if not exists avatar_url text,
  add column if not exists cover_url text;

create or replace function public.matrix_social_update_profile_media(
  p_avatar_url text default null,
  p_cover_url text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_avatar_url is not null and (length(p_avatar_url) > 2048 or p_avatar_url !~ '^https://') then
    raise exception 'Invalid avatar URL';
  end if;
  if p_cover_url is not null and (length(p_cover_url) > 2048 or p_cover_url !~ '^https://') then
    raise exception 'Invalid cover URL';
  end if;
  update public.matrix_social_profiles
     set avatar_url = p_avatar_url,
         cover_url = p_cover_url,
         updated_at = now()
   where user_id = auth.uid();
  if not found then
    raise exception 'MATRIX profile not found';
  end if;
end;
$$;

revoke all on function public.matrix_social_update_profile_media(text,text) from public;
grant execute on function public.matrix_social_update_profile_media(text,text) to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('matrix-social-profiles','matrix-social-profiles',true,8388608,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists matrix_social_profile_media_public_read on storage.objects;
create policy matrix_social_profile_media_public_read
on storage.objects for select
using (bucket_id = 'matrix-social-profiles');

drop policy if exists matrix_social_profile_media_insert_own on storage.objects;
create policy matrix_social_profile_media_insert_own
on storage.objects for insert to authenticated
with check (
  bucket_id = 'matrix-social-profiles'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists matrix_social_profile_media_update_own on storage.objects;
create policy matrix_social_profile_media_update_own
on storage.objects for update to authenticated
using (
  bucket_id = 'matrix-social-profiles'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'matrix-social-profiles'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists matrix_social_profile_media_delete_own on storage.objects;
create policy matrix_social_profile_media_delete_own
on storage.objects for delete to authenticated
using (
  bucket_id = 'matrix-social-profiles'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
