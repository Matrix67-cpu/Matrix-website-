-- MATRIX Social message deletion, per-user chat clearing, and secure profile-media RPC
-- Applied to the live Supabase project on 2026-11-30.
-- All privileged operations validate auth.uid(), conversation membership, and role.

create table if not exists public.matrix_social_dm_hidden_messages (
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.matrix_social_dm_messages(id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
alter table public.matrix_social_dm_hidden_messages enable row level security;
revoke all on public.matrix_social_dm_hidden_messages from anon, authenticated;
grant select on public.matrix_social_dm_hidden_messages to authenticated;
drop policy if exists matrix_social_dm_hidden_messages_read_own on public.matrix_social_dm_hidden_messages;
create policy matrix_social_dm_hidden_messages_read_own on public.matrix_social_dm_hidden_messages
for select to authenticated using (user_id = (select auth.uid()));

create table if not exists public.matrix_social_group_hidden_messages (
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid not null references public.matrix_social_messages(id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (user_id, message_id)
);
alter table public.matrix_social_group_hidden_messages enable row level security;
revoke all on public.matrix_social_group_hidden_messages from anon, authenticated;
grant select on public.matrix_social_group_hidden_messages to authenticated;
drop policy if exists matrix_social_group_hidden_messages_read_own on public.matrix_social_group_hidden_messages;
create policy matrix_social_group_hidden_messages_read_own on public.matrix_social_group_hidden_messages
for select to authenticated using (user_id = (select auth.uid()));

create or replace function private.matrix_social_dm_visible_messages(
  p_thread_id uuid, p_before timestamptz default null, p_limit integer default 100
) returns setof public.matrix_social_dm_messages
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not private.is_matrix_social_dm_member(p_thread_id) then
    raise exception 'You are not a member of this conversation';
  end if;
  return query
    select m.* from public.matrix_social_dm_messages m
    where m.thread_id = p_thread_id and m.deleted_at is null
      and (p_before is null or m.created_at < p_before)
      and not exists (
        select 1 from public.matrix_social_dm_hidden_messages h
        where h.user_id = v_uid and h.message_id = m.id
      )
    order by m.created_at desc
    limit greatest(1, least(coalesce(p_limit,100),100));
end;
$$;

create or replace function public.matrix_social_dm_visible_messages(
  p_thread_id uuid, p_before timestamptz default null, p_limit integer default 100
) returns setof public.matrix_social_dm_messages
language sql stable set search_path = ''
as $$ select * from private.matrix_social_dm_visible_messages(p_thread_id,p_before,p_limit); $$;

create or replace function private.matrix_social_group_visible_messages(
  p_group_id uuid, p_before timestamptz default null, p_limit integer default 100
) returns setof public.matrix_social_messages
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null or (not private.is_matrix_social_group_member(p_group_id) and not private.is_matrix_social_moderator()) then
    raise exception 'You are not a member of this community';
  end if;
  return query
    select m.* from public.matrix_social_messages m
    where m.group_id = p_group_id and m.deleted_at is null
      and (p_before is null or m.created_at < p_before)
      and not exists (
        select 1 from public.matrix_social_group_hidden_messages h
        where h.user_id = v_uid and h.message_id = m.id
      )
    order by m.created_at desc
    limit greatest(1, least(coalesce(p_limit,100),100));
end;
$$;

create or replace function public.matrix_social_group_visible_messages(
  p_group_id uuid, p_before timestamptz default null, p_limit integer default 100
) returns setof public.matrix_social_messages
language sql stable set search_path = ''
as $$ select * from private.matrix_social_group_visible_messages(p_group_id,p_before,p_limit); $$;

create or replace function private.matrix_social_dm_delete_message(p_message_id uuid, p_scope text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := (select auth.uid()); v_thread uuid; v_sender uuid;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_scope not in ('me','everyone') then raise exception 'Invalid delete scope'; end if;
  select m.thread_id,m.sender_id into v_thread,v_sender
  from public.matrix_social_dm_messages m
  where m.id=p_message_id and m.deleted_at is null;
  if v_thread is null or not private.is_matrix_social_dm_member(v_thread) then
    raise exception 'Message not found or access denied';
  end if;
  if p_scope='everyone' then
    if v_sender<>v_uid and not private.is_matrix_social_moderator() then
      raise exception 'Only the sender or a MATRIX moderator can delete this message for everyone';
    end if;
    update public.matrix_social_dm_messages set deleted_at=now() where id=p_message_id and deleted_at is null;
  else
    insert into public.matrix_social_dm_hidden_messages(user_id,message_id)
    values(v_uid,p_message_id) on conflict do nothing;
  end if;
  return true;
end;
$$;

create or replace function public.matrix_social_dm_delete_message(p_message_id uuid, p_scope text)
returns boolean language sql security invoker set search_path = ''
as $$ select private.matrix_social_dm_delete_message(p_message_id,p_scope); $$;

create or replace function private.matrix_social_group_delete_message(p_message_id uuid, p_scope text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := (select auth.uid()); v_group uuid; v_sender uuid;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_scope not in ('me','everyone') then raise exception 'Invalid delete scope'; end if;
  select m.group_id,m.sender_id into v_group,v_sender
  from public.matrix_social_messages m
  where m.id=p_message_id and m.deleted_at is null;
  if v_group is null or (not private.is_matrix_social_group_member(v_group) and not private.is_matrix_social_moderator()) then
    raise exception 'Message not found or access denied';
  end if;
  if p_scope='everyone' then
    if v_sender<>v_uid and not private.is_matrix_social_moderator() then
      raise exception 'Only the sender or a MATRIX moderator can delete this message for everyone';
    end if;
    update public.matrix_social_messages set deleted_at=now() where id=p_message_id and deleted_at is null;
  else
    insert into public.matrix_social_group_hidden_messages(user_id,message_id)
    values(v_uid,p_message_id) on conflict do nothing;
  end if;
  return true;
end;
$$;

create or replace function public.matrix_social_group_delete_message(p_message_id uuid, p_scope text)
returns boolean language sql security invoker set search_path = ''
as $$ select private.matrix_social_group_delete_message(p_message_id,p_scope); $$;

create or replace function private.matrix_social_dm_clear_thread(p_thread_id uuid, p_scope text)
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := (select auth.uid()); v_count integer := 0;
begin
  if v_uid is null or not private.is_matrix_social_dm_member(p_thread_id) then raise exception 'Conversation access denied'; end if;
  if p_scope not in ('me','everyone') then raise exception 'Invalid clear scope'; end if;
  if p_scope='everyone' then
    if not private.is_matrix_social_moderator() then raise exception 'Only MATRIX moderators can clear a conversation for everyone'; end if;
    update public.matrix_social_dm_messages set deleted_at=now()
    where thread_id=p_thread_id and deleted_at is null;
    get diagnostics v_count = row_count;
  else
    insert into public.matrix_social_dm_hidden_messages(user_id,message_id)
    select v_uid,m.id from public.matrix_social_dm_messages m
    where m.thread_id=p_thread_id and m.deleted_at is null
    on conflict do nothing;
    get diagnostics v_count = row_count;
  end if;
  return v_count;
end;
$$;

create or replace function public.matrix_social_dm_clear_thread(p_thread_id uuid, p_scope text)
returns integer language sql security invoker set search_path = ''
as $$ select private.matrix_social_dm_clear_thread(p_thread_id,p_scope); $$;

create or replace function private.matrix_social_group_clear_thread(p_group_id uuid, p_scope text)
returns integer language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := (select auth.uid()); v_count integer := 0;
begin
  if v_uid is null or (not private.is_matrix_social_group_member(p_group_id) and not private.is_matrix_social_moderator()) then raise exception 'Community access denied'; end if;
  if p_scope not in ('me','everyone') then raise exception 'Invalid clear scope'; end if;
  if p_scope='everyone' then
    if not private.is_matrix_social_moderator() then raise exception 'Only MATRIX moderators can clear a community for everyone'; end if;
    update public.matrix_social_messages set deleted_at=now()
    where group_id=p_group_id and deleted_at is null;
    get diagnostics v_count = row_count;
  else
    insert into public.matrix_social_group_hidden_messages(user_id,message_id)
    select v_uid,m.id from public.matrix_social_messages m
    where m.group_id=p_group_id and m.deleted_at is null
    on conflict do nothing;
    get diagnostics v_count = row_count;
  end if;
  return v_count;
end;
$$;

create or replace function public.matrix_social_group_clear_thread(p_group_id uuid, p_scope text)
returns integer language sql security invoker set search_path = ''
as $$ select private.matrix_social_group_clear_thread(p_group_id,p_scope); $$;

create or replace function private.matrix_social_update_profile_media(
  p_avatar_url text default null, p_cover_url text default null
) returns void language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  if p_avatar_url is not null and (length(p_avatar_url)>2048 or p_avatar_url !~ '^https://') then raise exception 'Invalid avatar URL'; end if;
  if p_cover_url is not null and (length(p_cover_url)>2048 or p_cover_url !~ '^https://') then raise exception 'Invalid cover URL'; end if;
  update public.matrix_social_profiles set avatar_url=p_avatar_url,cover_url=p_cover_url,updated_at=now()
  where user_id=(select auth.uid());
  if not found then raise exception 'MATRIX profile not found'; end if;
end;
$$;
revoke all on function private.matrix_social_update_profile_media(text,text) from public;
grant execute on function private.matrix_social_update_profile_media(text,text) to authenticated;

create or replace function public.matrix_social_update_profile_media(
  p_avatar_url text default null, p_cover_url text default null
) returns void language sql security invoker set search_path = ''
as $$ select private.matrix_social_update_profile_media(p_avatar_url,p_cover_url); $$;

revoke all on function private.matrix_social_dm_visible_messages(uuid,timestamptz,integer) from public;
revoke all on function private.matrix_social_group_visible_messages(uuid,timestamptz,integer) from public;
revoke all on function private.matrix_social_dm_delete_message(uuid,text) from public;
revoke all on function private.matrix_social_group_delete_message(uuid,text) from public;
revoke all on function private.matrix_social_dm_clear_thread(uuid,text) from public;
revoke all on function private.matrix_social_group_clear_thread(uuid,text) from public;
grant execute on function private.matrix_social_dm_visible_messages(uuid,timestamptz,integer) to authenticated;
grant execute on function private.matrix_social_group_visible_messages(uuid,timestamptz,integer) to authenticated;
grant execute on function private.matrix_social_dm_delete_message(uuid,text) to authenticated;
grant execute on function private.matrix_social_group_delete_message(uuid,text) to authenticated;
grant execute on function private.matrix_social_dm_clear_thread(uuid,text) to authenticated;
grant execute on function private.matrix_social_group_clear_thread(uuid,text) to authenticated;

revoke all on function public.matrix_social_dm_visible_messages(uuid,timestamptz,integer) from public, anon;
revoke all on function public.matrix_social_group_visible_messages(uuid,timestamptz,integer) from public, anon;
revoke all on function public.matrix_social_dm_delete_message(uuid,text) from public, anon;
revoke all on function public.matrix_social_group_delete_message(uuid,text) from public, anon;
revoke all on function public.matrix_social_dm_clear_thread(uuid,text) from public, anon;
revoke all on function public.matrix_social_group_clear_thread(uuid,text) from public, anon;
revoke all on function public.matrix_social_update_profile_media(text,text) from public, anon;
grant execute on function public.matrix_social_dm_visible_messages(uuid,timestamptz,integer) to authenticated;
grant execute on function public.matrix_social_group_visible_messages(uuid,timestamptz,integer) to authenticated;
grant execute on function public.matrix_social_dm_delete_message(uuid,text) to authenticated;
grant execute on function public.matrix_social_group_delete_message(uuid,text) to authenticated;
grant execute on function public.matrix_social_dm_clear_thread(uuid,text) to authenticated;
grant execute on function public.matrix_social_group_clear_thread(uuid,text) to authenticated;
grant execute on function public.matrix_social_update_profile_media(text,text) to authenticated;

create index if not exists matrix_social_dm_hidden_messages_message_idx on public.matrix_social_dm_hidden_messages(message_id);
create index if not exists matrix_social_group_hidden_messages_message_idx on public.matrix_social_group_hidden_messages(message_id);

notify pgrst, 'reload schema';
