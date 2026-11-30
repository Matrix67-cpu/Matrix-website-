-- Enforce the MATRIX Social deletion policy at the database boundary.
-- Students may hide any message only from their own view; moderators may delete for everyone.

create or replace function private.matrix_social_group_delete_message(p_message_id uuid, p_scope text)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_group uuid;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_scope not in ('me','everyone') then raise exception 'Invalid delete scope'; end if;

  select m.group_id into v_group
  from public.matrix_social_messages m
  where m.id=p_message_id and m.deleted_at is null;

  if v_group is null or (not private.is_matrix_social_group_member(v_group) and not private.is_matrix_social_moderator()) then
    raise exception 'Message not found or access denied';
  end if;

  if p_scope='everyone' then
    if not private.is_matrix_social_moderator() then
      raise exception 'Only MATRIX moderators can delete a message for everyone';
    end if;
    update public.matrix_social_messages set deleted_at=now()
    where id=p_message_id and deleted_at is null;
  else
    insert into public.matrix_social_group_hidden_messages(user_id,message_id)
    values(v_uid,p_message_id) on conflict do nothing;
  end if;
  return true;
end;
$function$;

create or replace function private.matrix_social_dm_delete_message(p_message_id uuid, p_scope text)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_thread uuid;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_scope not in ('me','everyone') then raise exception 'Invalid delete scope'; end if;

  select m.thread_id into v_thread
  from public.matrix_social_dm_messages m
  where m.id=p_message_id and m.deleted_at is null;

  if v_thread is null or not private.is_matrix_social_dm_member(v_thread) then
    raise exception 'Message not found or access denied';
  end if;

  if p_scope='everyone' then
    if not private.is_matrix_social_moderator() then
      raise exception 'Only MATRIX moderators can delete a message for everyone';
    end if;
    update public.matrix_social_dm_messages set deleted_at=now()
    where id=p_message_id and deleted_at is null;
  else
    insert into public.matrix_social_dm_hidden_messages(user_id,message_id)
    values(v_uid,p_message_id) on conflict do nothing;
  end if;
  return true;
end;
$function$;
