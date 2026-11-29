-- Keep private DM attachments readable only by the two conversation participants.
-- Keep Social moderators out of private DM Realtime topics while preserving group moderation.
drop policy if exists matrix_social_storage_read on storage.objects;
create policy matrix_social_storage_read on storage.objects
for select to authenticated using (
  bucket_id = 'matrix-social-files'
  and (
    (storage.foldername(name))[1] in (
      select m.group_id::text
      from public.matrix_social_members m
      where m.user_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.matrix_social_dm_threads d
      where 'dm-' || d.id::text = (storage.foldername(name))[1]
        and (d.member_low = (select auth.uid()) or d.member_high = (select auth.uid()))
    )
  )
);

drop policy if exists matrix_social_realtime_read on realtime.messages;
create policy matrix_social_realtime_read on realtime.messages
for select to authenticated using (
  extension in ('broadcast', 'presence')
  and (
    (select realtime.topic()) = 'matrix-social-presence'
    or exists (
      select 1 from public.matrix_social_members m
      where m.user_id = (select auth.uid())
        and (select realtime.topic()) = 'matrix-social-group:' || m.group_id::text
    )
    or (
      (select private.is_matrix_social_moderator())
      and exists (
        select 1 from public.matrix_social_groups g
        where (select realtime.topic()) = 'matrix-social-group:' || g.id::text
      )
    )
    or exists (
      select 1 from public.matrix_social_dm_threads d
      where (d.member_low = (select auth.uid()) or d.member_high = (select auth.uid()))
        and (select realtime.topic()) = 'matrix-social-dm:' || d.id::text
    )
  )
);