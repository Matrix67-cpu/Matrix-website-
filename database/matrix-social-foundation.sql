-- MATRIX Social: isolated community, identity, moderation and attachment foundation.
-- Does not alter MATRIX authentication roles or existing assistant/chat tables.

create table if not exists public.matrix_social_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  username text not null,
  username_key text not null unique,
  display_mode text not null default 'username' check (display_mode in ('username','anonymous')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matrix_social_username_length check (char_length(username) between 2 and 32)
);

create table if not exists public.matrix_social_groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  group_kind text not null default 'community' check (group_kind in ('community','study','announcements')),
  is_joinable boolean not null default true,
  allow_member_posts boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.matrix_social_members (
  group_id uuid not null references public.matrix_social_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id,user_id)
);

create table if not exists public.matrix_social_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.matrix_social_groups(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  attachment_path text,
  attachment_name text,
  attachment_mime text,
  attachment_size bigint,
  reply_to uuid references public.matrix_social_messages(id) on delete set null,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint matrix_social_message_content check (
    char_length(body) <= 8000 and
    (char_length(btrim(body)) > 0 or attachment_path is not null)
  ),
  constraint matrix_social_attachment_size check (attachment_size is null or attachment_size <= 52428800)
);

create index if not exists matrix_social_messages_group_created_idx
  on public.matrix_social_messages(group_id, created_at desc);
create index if not exists matrix_social_messages_sender_created_idx
  on public.matrix_social_messages(sender_id, created_at desc);

create table if not exists public.matrix_social_reactions (
  message_id uuid not null references public.matrix_social_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id,user_id,emoji)
);

create table if not exists public.matrix_social_moderators (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.matrix_social_restrictions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  banned_until timestamptz,
  muted_until timestamptz,
  reason text not null default '',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.matrix_social_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.matrix_social_messages(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists matrix_social_reports_status_created_idx
  on public.matrix_social_reports(status,created_at desc);

insert into public.matrix_social_groups(slug,name,description,group_kind,is_joinable,allow_member_posts)
values
 ('general','General Chat','المساحة العامة لكل طلاب MATRIX','community',true,true),
 ('study-rooms','Study Rooms','مذاكرة ومناقشة المواد والأسئلة','study',true,true),
 ('announcements','Announcements','الإعلانات والتنبيهات الرسمية من الإدارة','announcements',true,false),
 ('questions','Questions & Answers','اسأل زملاءك وشارك الحلول','community',true,true),
 ('resources','Study Resources','شارك مصادر ومراجع المذاكرة','study',true,true),
 ('student-lounge','Student Lounge','مساحة اجتماعية عامة للطلاب','community',true,true)
on conflict (slug) do update set
 name=excluded.name, description=excluded.description,
 group_kind=excluded.group_kind, is_joinable=excluded.is_joinable,
 allow_member_posts=excluded.allow_member_posts;

-- Direct-message tables must exist before Storage RLS policies reference them.
create table if not exists public.matrix_social_dm_threads (
 id uuid primary key default gen_random_uuid(),
 member_low uuid not null references public.profiles(id) on delete cascade,
 member_high uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 last_message_at timestamptz not null default now(),
 unique(member_low,member_high),
 check(member_low < member_high)
);
create table if not exists public.matrix_social_dm_messages (
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.matrix_social_dm_threads(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade,
 body text not null default '',
 attachment_path text,
 attachment_name text,
 attachment_mime text,
 attachment_size bigint,
 edited_at timestamptz,
 deleted_at timestamptz,
 created_at timestamptz not null default now(),
 check(char_length(body)<=8000 and (char_length(btrim(body))>0 or attachment_path is not null)),
 check(attachment_size is null or attachment_size<=52428800)
);


create or replace function private.is_matrix_social_moderator()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
      and p.id = '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid
  ) or exists (
    select 1 from public.matrix_social_moderators m
    where m.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_matrix_social_group_member(p_group_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.matrix_social_members m
    where m.group_id = p_group_id and m.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_matrix_social_moderator() from public, anon;
revoke all on function private.is_matrix_social_group_member(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_matrix_social_moderator() to authenticated;
grant execute on function private.is_matrix_social_group_member(uuid) to authenticated;

grant usage on schema public to authenticated;
grant select on public.matrix_social_profiles, public.matrix_social_groups, public.matrix_social_members,
 public.matrix_social_messages, public.matrix_social_reactions, public.matrix_social_moderators,
 public.matrix_social_restrictions, public.matrix_social_reports to authenticated;
grant insert on public.matrix_social_members, public.matrix_social_messages, public.matrix_social_reactions,
 public.matrix_social_reports to authenticated;
grant update on public.matrix_social_messages, public.matrix_social_reactions, public.matrix_social_reports to authenticated;
grant delete on public.matrix_social_members, public.matrix_social_reactions to authenticated;

alter table public.matrix_social_profiles enable row level security;
alter table public.matrix_social_groups enable row level security;
alter table public.matrix_social_members enable row level security;
alter table public.matrix_social_messages enable row level security;
alter table public.matrix_social_reactions enable row level security;
alter table public.matrix_social_moderators enable row level security;
alter table public.matrix_social_restrictions enable row level security;
alter table public.matrix_social_reports enable row level security;

drop policy if exists matrix_social_profiles_read on public.matrix_social_profiles;
create policy matrix_social_profiles_read on public.matrix_social_profiles
for select to authenticated using (true);

drop policy if exists matrix_social_groups_read on public.matrix_social_groups;
create policy matrix_social_groups_read on public.matrix_social_groups
for select to authenticated using (true);

drop policy if exists matrix_social_groups_admin_write on public.matrix_social_groups;
create policy matrix_social_groups_admin_write on public.matrix_social_groups
for all to authenticated using ((select private.is_matrix_social_moderator()))
with check ((select private.is_matrix_social_moderator()));

drop policy if exists matrix_social_members_read on public.matrix_social_members;
create policy matrix_social_members_read on public.matrix_social_members
for select to authenticated using ((select private.is_matrix_social_group_member(group_id)) or user_id=(select auth.uid()));

drop policy if exists matrix_social_members_join on public.matrix_social_members;
create policy matrix_social_members_join on public.matrix_social_members
for insert to authenticated with check (
 user_id=(select auth.uid()) and exists (
  select 1 from public.matrix_social_groups g where g.id=group_id and g.is_joinable=true
 )
);

drop policy if exists matrix_social_members_moderate on public.matrix_social_members;
create policy matrix_social_members_moderate on public.matrix_social_members
for delete to authenticated using (
 user_id=(select auth.uid()) or (select private.is_matrix_social_moderator())
);

drop policy if exists matrix_social_messages_read on public.matrix_social_messages;
create policy matrix_social_messages_read on public.matrix_social_messages
for select to authenticated using (
 deleted_at is null and ((select private.is_matrix_social_group_member(group_id)) or (select private.is_matrix_social_moderator()))
);

drop policy if exists matrix_social_messages_insert on public.matrix_social_messages;
create policy matrix_social_messages_insert on public.matrix_social_messages
for insert to authenticated with check (
 sender_id=(select auth.uid())
 and (select private.is_matrix_social_group_member(group_id))
 and exists(select 1 from public.matrix_social_groups g where g.id=group_id and (g.allow_member_posts=true or (select private.is_matrix_social_moderator())))
 and not exists(select 1 from public.matrix_social_restrictions r where r.user_id=(select auth.uid()) and (r.banned_until>now() or r.muted_until>now()))
);

drop policy if exists matrix_social_messages_update on public.matrix_social_messages;
create policy matrix_social_messages_update on public.matrix_social_messages
for update to authenticated using (
 (sender_id=(select auth.uid()) and (select private.is_matrix_social_group_member(group_id))) or (select private.is_matrix_social_moderator())
) with check (
 (sender_id=(select auth.uid()) and (select private.is_matrix_social_group_member(group_id))) or (select private.is_matrix_social_moderator())
);

drop policy if exists matrix_social_reactions_read on public.matrix_social_reactions;
create policy matrix_social_reactions_read on public.matrix_social_reactions
for select to authenticated using (
 exists(select 1 from public.matrix_social_messages m where m.id=message_id and (select private.is_matrix_social_group_member(m.group_id)))
);
drop policy if exists matrix_social_reactions_manage on public.matrix_social_reactions;
create policy matrix_social_reactions_manage on public.matrix_social_reactions
for all to authenticated using (user_id=(select auth.uid()))
with check (user_id=(select auth.uid()) and exists(
 select 1 from public.matrix_social_messages m where m.id=message_id and (select private.is_matrix_social_group_member(m.group_id))
));

drop policy if exists matrix_social_moderators_read on public.matrix_social_moderators;
create policy matrix_social_moderators_read on public.matrix_social_moderators
for select to authenticated using ((select private.is_matrix_social_moderator()) or user_id=(select auth.uid()));

drop policy if exists matrix_social_restrictions_read on public.matrix_social_restrictions;
create policy matrix_social_restrictions_read on public.matrix_social_restrictions
for select to authenticated using (user_id=(select auth.uid()) or (select private.is_matrix_social_moderator()));
drop policy if exists matrix_social_restrictions_manage on public.matrix_social_restrictions;
create policy matrix_social_restrictions_manage on public.matrix_social_restrictions
for all to authenticated using ((select private.is_matrix_social_moderator()))
with check ((select private.is_matrix_social_moderator()) and updated_by=(select auth.uid()));

drop policy if exists matrix_social_reports_insert on public.matrix_social_reports;
create policy matrix_social_reports_insert on public.matrix_social_reports
for insert to authenticated with check (reporter_id=(select auth.uid()));
drop policy if exists matrix_social_reports_read on public.matrix_social_reports;
create policy matrix_social_reports_read on public.matrix_social_reports
for select to authenticated using (reporter_id=(select auth.uid()) or (select private.is_matrix_social_moderator()));
drop policy if exists matrix_social_reports_update on public.matrix_social_reports;
create policy matrix_social_reports_update on public.matrix_social_reports
for update to authenticated using ((select private.is_matrix_social_moderator()))
with check ((select private.is_matrix_social_moderator()) and reviewed_by=(select auth.uid()));

create or replace function public.matrix_social_claim_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
 v_uid uuid := (select auth.uid());
 v_name text := btrim(regexp_replace(coalesce(p_username,''), '[[:space:]]+', ' ', 'g'));
 v_key text := lower(v_name);
begin
 if v_uid is null then return jsonb_build_object('ok',false,'code','auth_required'); end if;
 if char_length(v_name) < 2 or char_length(v_name) > 32 or v_name ~ '[[:cntrl:]]' then
   return jsonb_build_object('ok',false,'code','invalid_username');
 end if;
 insert into public.matrix_social_profiles(user_id,username,username_key)
 values(v_uid,v_name,v_key)
 on conflict (user_id) do update set username=excluded.username, username_key=excluded.username_key, updated_at=now();
 return jsonb_build_object('ok',true,'username',v_name);
exception when unique_violation then
 return jsonb_build_object('ok',false,'code','username_taken');
end;
$$;
revoke all on function public.matrix_social_claim_username(text) from public, anon;
grant execute on function public.matrix_social_claim_username(text) to authenticated;

create or replace function public.matrix_social_set_display_mode(p_mode text)
returns boolean
language plpgsql security definer set search_path=''
as $$
begin
 if (select auth.uid()) is null or p_mode not in ('username','anonymous') then return false; end if;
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
 if p_user_id = '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if exists(select 1 from public.matrix_social_moderators where user_id=p_user_id)
    and (select auth.uid()) <> '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then return false; end if;
 if p_hours < 1 or p_hours > 720 or p_action not in ('ban','mute') then return false; end if;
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

create or replace function public.matrix_social_grant_moderator(p_user_id uuid)
returns boolean
language plpgsql security definer set search_path=''
as $$
begin
 if (select auth.uid()) <> '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid
    or not exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin') then return false; end if;
 insert into public.matrix_social_moderators(user_id,granted_by)
 values(p_user_id,(select auth.uid())) on conflict(user_id) do nothing;
 return true;
end;
$$;
revoke all on function public.matrix_social_grant_moderator(uuid) from public, anon;
grant execute on function public.matrix_social_grant_moderator(uuid) to authenticated;

create or replace function public.matrix_social_join_group(p_group_id uuid)
returns boolean
language plpgsql security definer set search_path=''
as $$
begin
 if (select auth.uid()) is null then return false; end if;
 insert into public.matrix_social_members(group_id,user_id)
 select g.id,(select auth.uid()) from public.matrix_social_groups g where g.id=p_group_id and g.is_joinable
 on conflict do nothing;
 return found;
end;
$$;
revoke all on function public.matrix_social_join_group(uuid) from public, anon;
grant execute on function public.matrix_social_join_group(uuid) to authenticated;

create or replace function private.matrix_social_antispam()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_count integer;
begin
 if (select private.is_matrix_social_moderator()) then return new; end if;
 select count(*) into v_count from public.matrix_social_messages m
 where m.sender_id=new.sender_id and m.group_id=new.group_id
   and m.body=new.body and m.created_at>now()-interval '60 seconds';
 if v_count >= 3 then
   insert into public.matrix_social_restrictions(user_id,banned_until,reason,updated_by,updated_at)
   values(new.sender_id,now()+interval '1 hour','Repeated identical messages (automatic anti-spam)',null,now())
   on conflict(user_id) do update set banned_until=greatest(coalesce(matrix_social_restrictions.banned_until,now()),now()+interval '1 hour'),
    reason='Repeated identical messages (automatic anti-spam)',updated_at=now();
   return null;
 end if;
 return new;
end;
$$;
revoke all on function private.matrix_social_antispam() from public, anon, authenticated;
drop trigger if exists matrix_social_antispam_before_insert on public.matrix_social_messages;
create trigger matrix_social_antispam_before_insert before insert on public.matrix_social_messages
for each row execute function private.matrix_social_antispam();

-- Private attachment bucket: 50 MiB per file; large uploads should use resumable TUS.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values(
 'matrix-social-files','matrix-social-files',false,52428800,null
)
on conflict(id) do update set public=false,file_size_limit=52428800,allowed_mime_types=null;

drop policy if exists matrix_social_storage_upload on storage.objects;
create policy matrix_social_storage_upload on storage.objects
for insert to authenticated with check (
 bucket_id='matrix-social-files'
 and (
  (storage.foldername(name))[1] in (
    select m.group_id::text from public.matrix_social_members m where m.user_id=(select auth.uid())
  ) or exists(
    select 1 from public.matrix_social_dm_threads d
    where 'dm-'||d.id::text=(storage.foldername(name))[1]
      and (d.member_low=(select auth.uid()) or d.member_high=(select auth.uid()))
  )
 )
);
drop policy if exists matrix_social_storage_read on storage.objects;
create policy matrix_social_storage_read on storage.objects
for select to authenticated using (
 bucket_id='matrix-social-files'
 and (storage.foldername(name))[1] in (
  select m.group_id::text from public.matrix_social_members m where m.user_id=(select auth.uid())
 )
);
drop policy if exists matrix_social_storage_delete on storage.objects;
create policy matrix_social_storage_delete on storage.objects
for delete to authenticated using (
 bucket_id='matrix-social-files'
 and (storage.foldername(name))[2]=(select auth.uid())::text
);

-- Realtime Broadcast topics are scoped to authenticated room members.
drop policy if exists matrix_social_realtime_read on realtime.messages;
create policy matrix_social_realtime_read on realtime.messages
for select to authenticated using (
  extension in ('broadcast','presence') and (
    (select private.is_matrix_social_moderator()) or
    exists (
      select 1 from public.matrix_social_members m
      where m.user_id=(select auth.uid())
        and (select realtime.topic())='matrix-social-group:'||m.group_id::text
    ) or (select realtime.topic())='matrix-social-presence'
  )
);
drop policy if exists matrix_social_realtime_presence_write on realtime.messages;
create policy matrix_social_realtime_presence_write on realtime.messages
for insert to authenticated with check (
  extension='presence' and (select realtime.topic())='matrix-social-presence'
);

create or replace function private.matrix_social_broadcast_message()
returns trigger
language plpgsql
security definer
set search_path=''
as $body$
begin
  perform realtime.broadcast_changes(
    'matrix-social-group:'||new.group_id::text,
    tg_op,tg_op,tg_table_name,tg_table_schema,new,old
  );
  return null;
end;
$body$;
revoke all on function private.matrix_social_broadcast_message() from public,anon,authenticated;
drop trigger if exists matrix_social_broadcast_message_after_change on public.matrix_social_messages;
create trigger matrix_social_broadcast_message_after_change
after insert or update on public.matrix_social_messages
for each row execute function private.matrix_social_broadcast_message();

do $body$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_messages') then
  alter publication supabase_realtime add table public.matrix_social_messages;
 end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='matrix_social_dm_messages') then
  alter publication supabase_realtime add table public.matrix_social_dm_messages;
 end if;
end $body$;

-- Private one-to-one conversations (email addresses are never exposed).
create table if not exists public.matrix_social_dm_threads (
 id uuid primary key default gen_random_uuid(),
 member_low uuid not null references public.profiles(id) on delete cascade,
 member_high uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 last_message_at timestamptz not null default now(),
 unique(member_low,member_high),
 check(member_low < member_high)
);
create table if not exists public.matrix_social_dm_messages (
 id uuid primary key default gen_random_uuid(),
 thread_id uuid not null references public.matrix_social_dm_threads(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade,
 body text not null default '',
 attachment_path text,
 attachment_name text,
 attachment_mime text,
 attachment_size bigint,
 edited_at timestamptz,
 deleted_at timestamptz,
 created_at timestamptz not null default now(),
 check(char_length(body)<=8000 and (char_length(btrim(body))>0 or attachment_path is not null)),
 check(attachment_size is null or attachment_size<=52428800)
);
create index if not exists matrix_social_dm_messages_thread_created_idx
 on public.matrix_social_dm_messages(thread_id,created_at desc);

alter table public.matrix_social_dm_threads enable row level security;
alter table public.matrix_social_dm_messages enable row level security;
grant select on public.matrix_social_dm_threads,public.matrix_social_dm_messages to authenticated;
grant insert,update on public.matrix_social_dm_messages to authenticated;

create or replace function private.is_matrix_social_dm_member(p_thread_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.matrix_social_dm_threads t
 where t.id=p_thread_id and (t.member_low=(select auth.uid()) or t.member_high=(select auth.uid())));
$$;
revoke all on function private.is_matrix_social_dm_member(uuid) from public,anon;
grant execute on function private.is_matrix_social_dm_member(uuid) to authenticated;

drop policy if exists matrix_social_dm_threads_read on public.matrix_social_dm_threads;
create policy matrix_social_dm_threads_read on public.matrix_social_dm_threads
for select to authenticated using ((select private.is_matrix_social_dm_member(id)));
drop policy if exists matrix_social_dm_messages_read on public.matrix_social_dm_messages;
create policy matrix_social_dm_messages_read on public.matrix_social_dm_messages
for select to authenticated using (deleted_at is null and (select private.is_matrix_social_dm_member(thread_id)));
drop policy if exists matrix_social_dm_messages_insert on public.matrix_social_dm_messages;
create policy matrix_social_dm_messages_insert on public.matrix_social_dm_messages
for insert to authenticated with check (
 sender_id=(select auth.uid()) and (select private.is_matrix_social_dm_member(thread_id))
 and not exists(select 1 from public.matrix_social_restrictions r where r.user_id=(select auth.uid()) and (r.banned_until>now() or r.muted_until>now()))
);
drop policy if exists matrix_social_dm_messages_update on public.matrix_social_dm_messages;
create policy matrix_social_dm_messages_update on public.matrix_social_dm_messages
for update to authenticated using (
 (sender_id=(select auth.uid()) and (select private.is_matrix_social_dm_member(thread_id))) or (select private.is_matrix_social_moderator())
) with check (
 (sender_id=(select auth.uid()) and (select private.is_matrix_social_dm_member(thread_id))) or (select private.is_matrix_social_moderator())
);

create or replace function public.matrix_social_start_dm(p_other_user uuid)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_me uuid := (select auth.uid()); v_low uuid; v_high uuid; v_id uuid;
begin
 if v_me is null or p_other_user is null or p_other_user=v_me then return null; end if;
 if not exists(select 1 from public.matrix_social_profiles where user_id=p_other_user) then return null; end if;
 v_low:=least(v_me,p_other_user); v_high:=greatest(v_me,p_other_user);
 insert into public.matrix_social_dm_threads(member_low,member_high)
 values(v_low,v_high) on conflict(member_low,member_high) do nothing;
 select id into v_id from public.matrix_social_dm_threads where member_low=v_low and member_high=v_high;
 return v_id;
end;
$$;
revoke all on function public.matrix_social_start_dm(uuid) from public,anon;
grant execute on function public.matrix_social_start_dm(uuid) to authenticated;

drop policy if exists matrix_social_realtime_read on realtime.messages;
create policy matrix_social_realtime_read on realtime.messages
for select to authenticated using (
 extension in ('broadcast','presence') and (
   (select private.is_matrix_social_moderator()) or
   exists(select 1 from public.matrix_social_members m
    where m.user_id=(select auth.uid()) and (select realtime.topic())='matrix-social-group:'||m.group_id::text) or
   exists(select 1 from public.matrix_social_dm_threads d
    where (d.member_low=(select auth.uid()) or d.member_high=(select auth.uid()))
      and (select realtime.topic())='matrix-social-dm:'||d.id::text) or
   (select realtime.topic())='matrix-social-presence'
 )
);

create or replace function private.matrix_social_broadcast_dm_message()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 perform realtime.broadcast_changes('matrix-social-dm:'||new.thread_id::text,tg_op,tg_op,tg_table_name,tg_table_schema,new,old);
 return null;
end;
$$;
revoke all on function private.matrix_social_broadcast_dm_message() from public,anon,authenticated;
drop trigger if exists matrix_social_broadcast_dm_message_after_change on public.matrix_social_dm_messages;
create trigger matrix_social_broadcast_dm_message_after_change
after insert or update on public.matrix_social_dm_messages
for each row execute function private.matrix_social_broadcast_dm_message();



create or replace function private.matrix_social_dm_antispam()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_count integer;
begin
 if (select private.is_matrix_social_moderator()) then return new; end if;
 select count(*) into v_count from public.matrix_social_dm_messages m
 where m.sender_id=new.sender_id and m.thread_id=new.thread_id
   and m.body=new.body and m.created_at>now()-interval '60 seconds';
 if v_count >= 3 then
   insert into public.matrix_social_restrictions(user_id,banned_until,reason,updated_by,updated_at)
   values(new.sender_id,now()+interval '1 hour','Repeated identical direct messages (automatic anti-spam)',null,now())
   on conflict(user_id) do update set banned_until=greatest(coalesce(matrix_social_restrictions.banned_until,now()),now()+interval '1 hour'),
    reason='Repeated identical direct messages (automatic anti-spam)',updated_at=now();
   return null;
 end if;
 return new;
end;
$$;
revoke all on function private.matrix_social_dm_antispam() from public,anon,authenticated;
drop trigger if exists matrix_social_dm_antispam_before_insert on public.matrix_social_dm_messages;
create trigger matrix_social_dm_antispam_before_insert before insert on public.matrix_social_dm_messages
for each row execute function private.matrix_social_dm_antispam();

create or replace function private.matrix_social_dm_touch_thread()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 update public.matrix_social_dm_threads set last_message_at=now() where id=new.thread_id;
 return new;
end;
$$;
revoke all on function private.matrix_social_dm_touch_thread() from public,anon,authenticated;
drop trigger if exists matrix_social_dm_touch_thread_after_insert on public.matrix_social_dm_messages;
create trigger matrix_social_dm_touch_thread_after_insert after insert on public.matrix_social_dm_messages
for each row execute function private.matrix_social_dm_touch_thread();


alter table public.matrix_social_messages add column if not exists pinned_at timestamptz;
alter table public.matrix_social_dm_messages add column if not exists pinned_at timestamptz;

create table if not exists public.matrix_social_dm_reactions (
 message_id uuid not null references public.matrix_social_dm_messages(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 emoji text not null check(char_length(emoji) between 1 and 16),
 created_at timestamptz not null default now(),
 primary key(message_id,user_id,emoji)
);
alter table public.matrix_social_dm_reactions enable row level security;
grant select,insert,update,delete on public.matrix_social_dm_reactions to authenticated;
drop policy if exists matrix_social_dm_reactions_read on public.matrix_social_dm_reactions;
create policy matrix_social_dm_reactions_read on public.matrix_social_dm_reactions
for select to authenticated using (
 exists(select 1 from public.matrix_social_dm_messages m where m.id=message_id and (select private.is_matrix_social_dm_member(m.thread_id)))
);
drop policy if exists matrix_social_dm_reactions_manage on public.matrix_social_dm_reactions;
create policy matrix_social_dm_reactions_manage on public.matrix_social_dm_reactions
for all to authenticated using (user_id=(select auth.uid()))
with check (user_id=(select auth.uid()) and exists(
 select 1 from public.matrix_social_dm_messages m where m.id=message_id and (select private.is_matrix_social_dm_member(m.thread_id))
));
