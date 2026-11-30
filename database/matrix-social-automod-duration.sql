-- MATRIX Social automated anti-spam policy:
-- First detected repeat/flood violation: 60-minute ban.
-- Further violations within 30 days: 24-hour ban.
-- Automated rules target repeated identical messages and rapid flooding only;
-- reports about harassment, threats, profanity, or discriminatory content remain reviewable by moderators.

create or replace function private.matrix_social_should_restrict(
  p_user_id uuid,
  p_body text,
  p_table text,
  p_group_id uuid default null,
  p_thread_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_repeat_count integer := 0;
  v_flood_count integer := 0;
  v_category text;
  v_duration integer;
  v_history_count integer;
  v_action text;
  v_normalized text := lower(btrim(regexp_replace(coalesce(p_body,''),'[[:space:]]+',' ','g')));
  v_excerpt text := left(coalesce(p_body,''),240);
begin
  if p_user_id is null or (select private.is_matrix_social_moderator()) then return false; end if;
  if p_table not in ('matrix_social_messages','matrix_social_dm_messages') then return false; end if;

  if p_table='matrix_social_messages' then
    select count(*) into v_repeat_count
    from public.matrix_social_messages m
    where m.sender_id=p_user_id and m.group_id=p_group_id
      and lower(btrim(regexp_replace(coalesce(m.body,''),'[[:space:]]+',' ','g')))=v_normalized
      and m.created_at>now()-interval '60 seconds';
    select count(*) into v_flood_count
    from public.matrix_social_messages m
    where m.sender_id=p_user_id and m.created_at>now()-interval '15 seconds';
  else
    select count(*) into v_repeat_count
    from public.matrix_social_dm_messages m
    where m.sender_id=p_user_id and m.thread_id=p_thread_id
      and lower(btrim(regexp_replace(coalesce(m.body,''),'[[:space:]]+',' ','g')))=v_normalized
      and m.created_at>now()-interval '60 seconds';
    select count(*) into v_flood_count
    from public.matrix_social_dm_messages m
    where m.sender_id=p_user_id and m.created_at>now()-interval '15 seconds';
  end if;

  if char_length(v_normalized)<3 or (v_repeat_count<2 and v_flood_count<7) then return false; end if;
  v_category := case when v_repeat_count>=2 then 'repeat_spam' else 'message_flood' end;

  select count(*) into v_history_count
  from public.matrix_social_moderation_events e
  where e.user_id=p_user_id and e.created_at>now()-interval '30 days';

  v_action := 'ban';
  v_duration := case when v_history_count=0 then 60 else 1440 end;

  insert into public.matrix_social_moderation_events
    (user_id,message_table,category,message_excerpt,duration_minutes,action)
  values(p_user_id,p_table,v_category,v_excerpt,v_duration,v_action);

  insert into public.matrix_social_restrictions
    (user_id,banned_until,reason,updated_by,updated_at)
  values(
    p_user_id,
    now()+make_interval(mins=>v_duration),
    case when v_category='repeat_spam' then 'Automatic moderation: repeated identical messages'
         else 'Automatic moderation: message flood' end,
    null,
    now()
  )
  on conflict(user_id) do update set
    banned_until=greatest(coalesce(public.matrix_social_restrictions.banned_until,now()),excluded.banned_until),
    reason=excluded.reason,
    updated_by=null,
    updated_at=now();

  return true;
end;
$function$;

create or replace function private.matrix_social_moderate_minutes(
  p_user_id uuid,
  p_minutes integer,
  p_reason text,
  p_action text default 'ban'
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
begin
 if not (select private.is_matrix_social_moderator()) then return false; end if;
 if p_user_id is null or p_user_id='6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if exists(select 1 from public.matrix_social_moderators where user_id=p_user_id)
    and (select auth.uid())<>'6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if p_minutes not in (60,120,180,1440,5256000) or p_action not in ('ban','mute') then return false; end if;
 insert into public.matrix_social_restrictions(user_id,banned_until,muted_until,reason,updated_by,updated_at)
 values(
  p_user_id,
  case when p_action='ban' and p_minutes=5256000 then 'infinity'::timestamptz when p_action='ban' then now()+make_interval(mins=>p_minutes) else null end,
  case when p_action='mute' then now()+make_interval(mins=>p_minutes) else null end,
  left(coalesce(p_reason,'Moderator action'),500),(select auth.uid()),now()
 )
 on conflict(user_id) do update set
  banned_until=case when p_action='ban' then excluded.banned_until else public.matrix_social_restrictions.banned_until end,
  muted_until=case when p_action='mute' then excluded.muted_until else public.matrix_social_restrictions.muted_until end,
  reason=excluded.reason,updated_by=excluded.updated_by,updated_at=now();
 insert into public.matrix_social_moderation_events(user_id,message_table,category,message_excerpt,duration_minutes,action)
 values(p_user_id,'matrix_social_messages','manual_action',left(coalesce(p_reason,'Moderator action'),240),p_minutes,p_action);
 return true;
end;
$function$;