-- MATRIX Social: distinguish online heartbeats from last-seen and allow owner/admin indefinite bans.
create or replace function private.matrix_social_touch_presence(p_online boolean)
returns timestamptz language plpgsql security definer set search_path='' as $$
declare v_seen timestamptz;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
 v_seen:=case when coalesce(p_online,false) then null else now() end;
 update public.matrix_social_profiles
 set last_seen_at=case when coalesce(p_online,false) then last_seen_at else now() end,
     updated_at=now()
 where user_id=(select auth.uid());
 if not found then raise exception 'MATRIX profile not found'; end if;
 return v_seen;
end; $$;
create or replace function private.matrix_social_moderate_minutes(p_user_id uuid,p_minutes integer,p_reason text,p_action text default 'ban')
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not (select private.is_matrix_social_moderator()) then return false; end if;
 if p_user_id is null or p_user_id='6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if exists(select 1 from public.matrix_social_moderators where user_id=p_user_id) and (select auth.uid())<>'6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if p_minutes not in (15,30,60,120,180,1440,5256000) or p_action not in ('ban','mute') then return false; end if;
 insert into public.matrix_social_restrictions(user_id,banned_until,muted_until,reason,updated_by,updated_at)
 values(p_user_id,
  case when p_action='ban' and p_minutes=5256000 then 'infinity'::timestamptz when p_action='ban' then now()+make_interval(mins=>p_minutes) else null end,
  case when p_action='mute' then now()+make_interval(mins=>p_minutes) else null end,
  left(coalesce(p_reason,'Moderator action'),500),(select auth.uid()),now())
 on conflict(user_id) do update set
  banned_until=case when p_action='ban' then excluded.banned_until else public.matrix_social_restrictions.banned_until end,
  muted_until=case when p_action='mute' then excluded.muted_until else public.matrix_social_restrictions.muted_until end,
  reason=excluded.reason,updated_by=excluded.updated_by,updated_at=now();
 insert into public.matrix_social_moderation_events(user_id,message_table,category,message_excerpt,duration_minutes,action)
 values(p_user_id,'matrix_social_messages','manual_action',left(coalesce(p_reason,'Moderator action'),240),p_minutes,p_action);
 return true;
end; $$;
revoke all on function private.matrix_social_touch_presence(boolean) from public;
grant execute on function private.matrix_social_touch_presence(boolean) to authenticated;
revoke all on function private.matrix_social_moderate_minutes(uuid,integer,text,text) from public;
grant execute on function private.matrix_social_moderate_minutes(uuid,integer,text,text) to authenticated;
notify pgrst,'reload schema';
