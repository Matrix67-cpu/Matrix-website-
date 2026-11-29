-- MATRIX Social hardening: avoid overlapping permissive policies and index foreign keys.
drop policy if exists matrix_social_groups_admin_write on public.matrix_social_groups;
drop policy if exists matrix_social_groups_admin_insert on public.matrix_social_groups;
create policy matrix_social_groups_admin_insert on public.matrix_social_groups
for insert to authenticated with check ((select private.is_matrix_social_moderator()));
drop policy if exists matrix_social_groups_admin_update on public.matrix_social_groups;
create policy matrix_social_groups_admin_update on public.matrix_social_groups
for update to authenticated using ((select private.is_matrix_social_moderator()))
with check ((select private.is_matrix_social_moderator()));
drop policy if exists matrix_social_groups_admin_delete on public.matrix_social_groups;
create policy matrix_social_groups_admin_delete on public.matrix_social_groups
for delete to authenticated using ((select private.is_matrix_social_moderator()));

drop policy if exists matrix_social_reactions_manage on public.matrix_social_reactions;
drop policy if exists matrix_social_reactions_insert on public.matrix_social_reactions;
create policy matrix_social_reactions_insert on public.matrix_social_reactions
for insert to authenticated with check (
 user_id=(select auth.uid()) and exists(
  select 1 from public.matrix_social_messages m where m.id=message_id
   and ((select private.is_matrix_social_group_member(m.group_id)) or (select private.is_matrix_social_moderator()))
 )
);
drop policy if exists matrix_social_reactions_update on public.matrix_social_reactions;
create policy matrix_social_reactions_update on public.matrix_social_reactions
for update to authenticated using (user_id=(select auth.uid()))
with check (user_id=(select auth.uid()) and exists(
 select 1 from public.matrix_social_messages m where m.id=message_id
  and ((select private.is_matrix_social_group_member(m.group_id)) or (select private.is_matrix_social_moderator()))
));
drop policy if exists matrix_social_reactions_delete on public.matrix_social_reactions;
create policy matrix_social_reactions_delete on public.matrix_social_reactions
for delete to authenticated using (user_id=(select auth.uid()));

-- Restrictions are changed only through guarded SECURITY DEFINER moderation/anti-spam functions.
drop policy if exists matrix_social_restrictions_manage on public.matrix_social_restrictions;

drop policy if exists matrix_social_dm_reactions_manage on public.matrix_social_dm_reactions;
drop policy if exists matrix_social_dm_reactions_insert on public.matrix_social_dm_reactions;
create policy matrix_social_dm_reactions_insert on public.matrix_social_dm_reactions
for insert to authenticated with check (
 user_id=(select auth.uid()) and exists(
  select 1 from public.matrix_social_dm_messages m where m.id=message_id
   and (select private.is_matrix_social_dm_member(m.thread_id))
 )
);
drop policy if exists matrix_social_dm_reactions_update on public.matrix_social_dm_reactions;
create policy matrix_social_dm_reactions_update on public.matrix_social_dm_reactions
for update to authenticated using (user_id=(select auth.uid()))
with check (user_id=(select auth.uid()) and exists(
 select 1 from public.matrix_social_dm_messages m where m.id=message_id
  and (select private.is_matrix_social_dm_member(m.thread_id))
));
drop policy if exists matrix_social_dm_reactions_delete on public.matrix_social_dm_reactions;
create policy matrix_social_dm_reactions_delete on public.matrix_social_dm_reactions
for delete to authenticated using (user_id=(select auth.uid()));

create index if not exists matrix_social_dm_messages_sender_idx on public.matrix_social_dm_messages(sender_id);
create index if not exists matrix_social_dm_threads_member_high_idx on public.matrix_social_dm_threads(member_high);
create index if not exists matrix_social_dm_reactions_user_idx on public.matrix_social_dm_reactions(user_id);
create index if not exists matrix_social_members_user_idx on public.matrix_social_members(user_id);
create index if not exists matrix_social_messages_reply_to_idx on public.matrix_social_messages(reply_to);
create index if not exists matrix_social_moderators_granted_by_idx on public.matrix_social_moderators(granted_by);
create index if not exists matrix_social_reactions_user_idx on public.matrix_social_reactions(user_id);
create index if not exists matrix_social_reports_message_idx on public.matrix_social_reports(message_id);
create index if not exists matrix_social_reports_reported_user_idx on public.matrix_social_reports(reported_user_id);
create index if not exists matrix_social_reports_reporter_idx on public.matrix_social_reports(reporter_id);
create index if not exists matrix_social_reports_reviewed_by_idx on public.matrix_social_reports(reviewed_by);
create index if not exists matrix_social_restrictions_updated_by_idx on public.matrix_social_restrictions(updated_by);

create or replace function public.matrix_social_set_display_mode(p_mode text)
returns boolean
language plpgsql security definer set search_path=''
as $$
begin
 if (select auth.uid()) is null or p_mode is null or p_mode not in ('username','anonymous') then return false; end if;
 update public.matrix_social_profiles set display_mode=p_mode,updated_at=now()
 where user_id=(select auth.uid());
 return found;
end;
$$;
revoke all on function public.matrix_social_set_display_mode(text) from public, anon;
grant execute on function public.matrix_social_set_display_mode(text) to authenticated;

create or replace function public.matrix_social_moderate(p_user_id uuid,p_hours integer,p_reason text,p_action text default 'ban')
returns boolean
language plpgsql security definer set search_path=''
as $$
begin
 if not (select private.is_matrix_social_moderator()) then return false; end if;
 if p_user_id is null or p_user_id = '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if exists(select 1 from public.matrix_social_moderators where user_id=p_user_id)
    and (select auth.uid()) <> '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if p_hours is null or p_hours < 1 or p_hours > 720 or p_action is null or p_action not in ('ban','mute') then return false; end if;
 insert into public.matrix_social_restrictions(user_id,banned_until,muted_until,reason,updated_by,updated_at)
 values(p_user_id,
   case when p_action='ban' then now()+make_interval(hours=>p_hours) else null end,
   case when p_action='mute' then now()+make_interval(hours=>p_hours) else null end,
   left(coalesce(p_reason,''),500),(select auth.uid()),now())
 on conflict(user_id) do update set
   banned_until=case when p_action='ban' then excluded.banned_until else matrix_social_restrictions.banned_until end,
   muted_until=case when p_action='mute' then excluded.muted_until else matrix_social_restrictions.muted_until end,
   reason=excluded.reason,updated_by=excluded.updated_by,updated_at=now();
 return true;
end;
$$;
revoke all on function public.matrix_social_moderate(uuid,integer,text,text) from public, anon;
grant execute on function public.matrix_social_moderate(uuid,integer,text,text) to authenticated;
