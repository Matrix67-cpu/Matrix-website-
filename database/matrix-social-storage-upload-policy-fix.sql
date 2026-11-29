-- Qualify the Storage object name to avoid resolving it to matrix_social_groups.name.
drop policy if exists matrix_social_storage_upload on storage.objects;
create policy matrix_social_storage_upload on storage.objects
for insert to authenticated with check (
  bucket_id = 'matrix-social-files'
  and not exists (
    select 1
    from public.matrix_social_restrictions r
    where r.user_id = (select auth.uid())
      and (r.banned_until > now() or r.muted_until > now())
  )
  and (
    exists (
      select 1
      from public.matrix_social_members m
      join public.matrix_social_groups g on g.id = m.group_id
      where m.user_id = (select auth.uid())
        and g.id::text = (storage.foldername(storage.objects.name))[1]
        and (g.allow_member_posts = true or (select private.is_matrix_social_moderator()))
    )
    or exists (
      select 1
      from public.matrix_social_dm_threads d
      where 'dm-' || d.id::text = (storage.foldername(storage.objects.name))[1]
        and (d.member_low = (select auth.uid()) or d.member_high = (select auth.uid()))
    )
  )
);