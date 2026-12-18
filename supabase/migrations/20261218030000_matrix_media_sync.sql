-- ============================================================================
-- MATRIX Media sync migration (Batch 37c) -- MANUAL APPLY ONLY
-- Paste the WHOLE file once into Supabase Dashboard -> SQL Editor -> Run.
-- Nothing here is auto-applied by Muse. No secrets, no personal data.
--
-- Builds on the existing schema:
--   public.matrix_chat_messages (id, user_id, display_name, body,
--                                attachment_url, is_admin, created_at)
--   public.matrix_chat_bans     (user_id, banned_until, reason, created_at)
--   public.profiles             (id, role)   -- admin = role = 'admin'
--
-- Idempotent as far as practical: safe to re-run. The whole file runs in one
-- transaction, so if any statement errors, NOTHING is applied (fix the error
-- and re-run the whole file; do not run fragments).
-- Requires PostgreSQL 13+ (gen_random_uuid is core) -- Supabase qualifies.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1) Base tables (created only if missing; existing data untouched)
-- ----------------------------------------------------------------------------
create table if not exists public.matrix_chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'طالب MATRIX',
  body text not null check (char_length(body) between 1 and 2000),
  attachment_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.matrix_chat_bans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  banned_until timestamptz not null,
  reason text,
  created_at timestamptz not null default now()
);

-- Only created if the project somehow has no profiles table yet.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2) New columns
--    messages.channel = surface: 'chat' (main chat) | 'channel' (official
--                       channel, admin-only publishing)
--    messages.room    = room slug inside the surface ('main' by default)
--    profiles.nickname / avatar_url = public identity in MATRIX Media
-- ----------------------------------------------------------------------------
alter table public.matrix_chat_messages
  add column if not exists channel text not null default 'chat'
    check (channel in ('chat', 'channel')),
  add column if not exists room text not null default 'main'
    check (char_length(btrim(room)) between 1 and 64);

alter table public.matrix_chat_bans
  add column if not exists banned_by uuid
    references auth.users(id) on delete set null;

alter table public.profiles
  add column if not exists nickname text,
  add column if not exists avatar_url text
    check (avatar_url is null or char_length(avatar_url) <= 2048),
  add column if not exists created_at timestamptz not null default now();

-- Unique nickname, case-insensitive, WITHOUT breaking existing data:
-- if duplicate nicknames already exist, the index is skipped with a NOTICE
-- (nothing is renamed or deleted). Fix duplicates manually, then re-run.
do $$
begin
  if exists (
    select 1
    from public.profiles
    where nickname is not null and btrim(nickname) <> ''
    group by lower(btrim(nickname))
    having count(*) > 1
  ) then
    raise notice 'MATRIX: duplicate nicknames exist; unique nickname index SKIPPED. Resolve duplicates, then re-run this file.';
  else
    create unique index if not exists profiles_nickname_lower_uidx
      on public.profiles (lower(btrim(nickname)))
      where nickname is not null and btrim(nickname) <> '';
  end if;
end $$;

-- Nickname length guard, added only if no existing row would violate it.
do $$
begin
  if not exists (
        select 1 from pg_constraint
        where conname = 'profiles_nickname_length_check'
          and conrelid = 'public.profiles'::regclass)
     and not exists (
        select 1 from public.profiles
        where nickname is not null
          and char_length(btrim(nickname)) not between 2 and 32)
  then
    alter table public.profiles
      add constraint profiles_nickname_length_check
      check (nickname is null
             or char_length(btrim(nickname)) between 2 and 32);
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 3) Helper functions (security definer => no RLS recursion on profiles/bans)
-- ----------------------------------------------------------------------------
create or replace function public.matrix_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.matrix_is_banned()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.matrix_chat_bans b
    where b.user_id = auth.uid() and b.banned_until > now()
  );
$$;

revoke all on function public.matrix_is_admin() from public;
revoke all on function public.matrix_is_banned() from public;
grant execute on function public.matrix_is_admin() to authenticated;
grant execute on function public.matrix_is_banned() to authenticated;

-- ----------------------------------------------------------------------------
-- 4) Extra MATRIX Media tables (simple designs, all cascade-cleaned)
-- ----------------------------------------------------------------------------
create table if not exists public.matrix_chat_reactions (
  message_id uuid not null
    references public.matrix_chat_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 32),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create table if not exists public.matrix_chat_comments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null
    references public.matrix_chat_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'طالب MATRIX',
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.matrix_polls (
  id uuid primary key default gen_random_uuid(),
  message_id uuid
    references public.matrix_chat_messages(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  question text not null check (char_length(btrim(question)) between 1 and 300),
  options jsonb not null check (
    jsonb_typeof(options) = 'array'
    and jsonb_array_length(options) between 2 and 6
  ),
  closes_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.matrix_poll_votes (
  poll_id uuid not null
    references public.matrix_polls(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  option_index integer not null check (option_index >= 0),
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);

create table if not exists public.matrix_game_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opponent_id uuid references auth.users(id) on delete set null,
  game text not null default 'main'
    check (char_length(btrim(game)) between 1 and 64),
  result text not null check (result in ('win', 'loss', 'draw')),
  score integer not null default 0 check (score between 0 and 10000000),
  created_at timestamptz not null default now(),
  check (opponent_id is null or opponent_id <> user_id)
);

-- Indexes for the hot paths (feed, comments, reactions, votes, leaderboard)
create index if not exists matrix_chat_messages_feed_idx
  on public.matrix_chat_messages (channel, room, created_at desc);
create index if not exists matrix_chat_messages_user_idx
  on public.matrix_chat_messages (user_id, created_at desc);
create index if not exists matrix_chat_comments_message_idx
  on public.matrix_chat_comments (message_id, created_at);
create index if not exists matrix_chat_reactions_message_idx
  on public.matrix_chat_reactions (message_id);
create index if not exists matrix_poll_votes_poll_idx
  on public.matrix_poll_votes (poll_id);
create index if not exists matrix_game_matches_user_idx
  on public.matrix_game_matches (user_id, created_at desc);
create index if not exists matrix_game_matches_score_idx
  on public.matrix_game_matches (game, score desc);

-- ----------------------------------------------------------------------------
-- 5) Anti-spoof triggers
--    a) is_admin on a message is forced from profiles.role for signed-in
--       users (a client cannot fake the admin badge). SQL Editor / service
--       inserts (auth.uid() is null) keep the value they set.
--    b) A signed-in non-admin can never change profiles.role or profiles.id,
--       even though the update-own policy below lets them edit nickname/avatar.
-- ----------------------------------------------------------------------------
create or replace function public.matrix_force_is_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.is_admin := public.matrix_is_admin();
  end if;
  return new;
end $$;

drop trigger if exists matrix_messages_force_is_admin
  on public.matrix_chat_messages;
create trigger matrix_messages_force_is_admin
  before insert or update on public.matrix_chat_messages
  for each row execute function public.matrix_force_is_admin();

create or replace function public.matrix_guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.matrix_is_admin() then
    if new.id is distinct from old.id
       or new.role is distinct from old.role then
      raise exception 'MATRIX: role/id can only be changed by an admin';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists matrix_profiles_guard_role on public.profiles;
create trigger matrix_profiles_guard_role
  before update on public.profiles
  for each row execute function public.matrix_guard_profile_role();

-- ----------------------------------------------------------------------------
-- 6) Row Level Security
--    Rules: signed-in users read; insert = own row + not banned;
--    channel surface = admin-only publishing; delete = own or admin;
--    bans = admin only. Policies are dropped/recreated => idempotent.
-- ----------------------------------------------------------------------------
alter table public.matrix_chat_messages enable row level security;
alter table public.matrix_chat_bans enable row level security;
alter table public.profiles enable row level security;
alter table public.matrix_chat_reactions enable row level security;
alter table public.matrix_chat_comments enable row level security;
alter table public.matrix_polls enable row level security;
alter table public.matrix_poll_votes enable row level security;
alter table public.matrix_game_matches enable row level security;

-- messages ---------------------------------------------------------------
drop policy if exists chat_read_authenticated on public.matrix_chat_messages;
create policy chat_read_authenticated on public.matrix_chat_messages
  for select to authenticated using (true);

drop policy if exists chat_insert_own_not_banned on public.matrix_chat_messages;
create policy chat_insert_own_not_banned on public.matrix_chat_messages
  for insert to authenticated with check (
    user_id = auth.uid()
    and not public.matrix_is_banned()
    and (channel <> 'channel' or public.matrix_is_admin())
  );

drop policy if exists chat_delete_own on public.matrix_chat_messages;
create policy chat_delete_own on public.matrix_chat_messages
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists chat_delete_admin on public.matrix_chat_messages;
create policy chat_delete_admin on public.matrix_chat_messages
  for delete to authenticated using (public.matrix_is_admin());

-- No UPDATE policy on messages: posts are not editable from the client.

-- bans -------------------------------------------------------------------
drop policy if exists bans_read_own on public.matrix_chat_bans;
create policy bans_read_own on public.matrix_chat_bans
  for select to authenticated using (user_id = auth.uid());

drop policy if exists bans_read_admin on public.matrix_chat_bans;
create policy bans_read_admin on public.matrix_chat_bans
  for select to authenticated using (public.matrix_is_admin());

drop policy if exists bans_insert_admin on public.matrix_chat_bans;
create policy bans_insert_admin on public.matrix_chat_bans
  for insert to authenticated with check (
    public.matrix_is_admin() and user_id <> auth.uid()
  );

drop policy if exists bans_update_admin on public.matrix_chat_bans;
create policy bans_update_admin on public.matrix_chat_bans
  for update to authenticated
  using (public.matrix_is_admin())
  with check (public.matrix_is_admin() and user_id <> auth.uid());

drop policy if exists bans_delete_admin on public.matrix_chat_bans;
create policy bans_delete_admin on public.matrix_chat_bans
  for delete to authenticated using (public.matrix_is_admin());

-- profiles ---------------------------------------------------------------
-- NOTE: read-all for signed-in users exposes every profiles column to them.
-- Before applying, check the profiles columns (query in TEST.md). If it holds
-- private columns (email/phone/...), delete this one policy block first and
-- keep nickname/avatar reads to a view instead.
-- No read-all policy on profiles (would expose every column). Public
-- nickname/avatar/role only, via a narrow view:
create or replace view public.matrix_public_profiles as
  select id, nickname, avatar_url, role from public.profiles;
revoke all on public.matrix_public_profiles from anon;
grant select on public.matrix_public_profiles to authenticated;

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (
    id = auth.uid()
    and (coalesce(role, '') <> 'admin' or public.matrix_is_admin())
  );

-- Own-row update (nickname/avatar/...). Role/id changes are blocked for
-- non-admins by the guard trigger above.
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.matrix_is_admin())
  with check (id = auth.uid() or public.matrix_is_admin());

-- reactions --------------------------------------------------------------
drop policy if exists reactions_read_authenticated on public.matrix_chat_reactions;
create policy reactions_read_authenticated on public.matrix_chat_reactions
  for select to authenticated using (true);

drop policy if exists reactions_insert_own on public.matrix_chat_reactions;
create policy reactions_insert_own on public.matrix_chat_reactions
  for insert to authenticated with check (
    user_id = auth.uid() and not public.matrix_is_banned()
  );

drop policy if exists reactions_delete_own on public.matrix_chat_reactions;
create policy reactions_delete_own on public.matrix_chat_reactions
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists reactions_delete_admin on public.matrix_chat_reactions;
create policy reactions_delete_admin on public.matrix_chat_reactions
  for delete to authenticated using (public.matrix_is_admin());

-- comments ---------------------------------------------------------------
drop policy if exists comments_read_authenticated on public.matrix_chat_comments;
create policy comments_read_authenticated on public.matrix_chat_comments
  for select to authenticated using (true);

drop policy if exists comments_insert_own on public.matrix_chat_comments;
create policy comments_insert_own on public.matrix_chat_comments
  for insert to authenticated with check (
    user_id = auth.uid() and not public.matrix_is_banned()
  );

drop policy if exists comments_delete_own on public.matrix_chat_comments;
create policy comments_delete_own on public.matrix_chat_comments
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists comments_delete_admin on public.matrix_chat_comments;
create policy comments_delete_admin on public.matrix_chat_comments
  for delete to authenticated using (public.matrix_is_admin());

-- polls (channel feature: only admin creates) -----------------------------
drop policy if exists polls_read_authenticated on public.matrix_polls;
create policy polls_read_authenticated on public.matrix_polls
  for select to authenticated using (true);

drop policy if exists polls_insert_admin on public.matrix_polls;
create policy polls_insert_admin on public.matrix_polls
  for insert to authenticated with check (
    created_by = auth.uid() and public.matrix_is_admin()
  );

drop policy if exists polls_update_admin on public.matrix_polls;
create policy polls_update_admin on public.matrix_polls
  for update to authenticated
  using (public.matrix_is_admin())
  with check (public.matrix_is_admin());

drop policy if exists polls_delete_admin on public.matrix_polls;
create policy polls_delete_admin on public.matrix_polls
  for delete to authenticated using (public.matrix_is_admin());

-- poll votes (one per user; update own row to change the vote) ------------
drop policy if exists poll_votes_read_authenticated on public.matrix_poll_votes;
create policy poll_votes_read_authenticated on public.matrix_poll_votes
  for select to authenticated using (true);

drop policy if exists poll_votes_insert_own on public.matrix_poll_votes;
create policy poll_votes_insert_own on public.matrix_poll_votes
  for insert to authenticated with check (
    user_id = auth.uid()
    and not public.matrix_is_banned()
    and exists (
      select 1 from public.matrix_polls p
      where p.id = poll_id
        and option_index < jsonb_array_length(p.options)
        and (p.closes_at is null or p.closes_at > now())
    )
  );

drop policy if exists poll_votes_update_own on public.matrix_poll_votes;
create policy poll_votes_update_own on public.matrix_poll_votes
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and not public.matrix_is_banned()
    and exists (
      select 1 from public.matrix_polls p
      where p.id = poll_id
        and option_index < jsonb_array_length(p.options)
        and (p.closes_at is null or p.closes_at > now())
    )
  );

drop policy if exists poll_votes_delete_own on public.matrix_poll_votes;
create policy poll_votes_delete_own on public.matrix_poll_votes
  for delete to authenticated using (user_id = auth.uid());

-- game matches -------------------------------------------------------------
drop policy if exists game_matches_read_authenticated on public.matrix_game_matches;
create policy game_matches_read_authenticated on public.matrix_game_matches
  for select to authenticated using (true);

drop policy if exists game_matches_insert_own on public.matrix_game_matches;
create policy game_matches_insert_own on public.matrix_game_matches
  for insert to authenticated with check (
    user_id = auth.uid() and not public.matrix_is_banned()
  );

drop policy if exists game_matches_delete_own on public.matrix_game_matches;
create policy game_matches_delete_own on public.matrix_game_matches
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists game_matches_delete_admin on public.matrix_game_matches;
create policy game_matches_delete_admin on public.matrix_game_matches
  for delete to authenticated using (public.matrix_is_admin());

-- Table privileges for the new tables (RLS above is the real gate).
-- profiles privileges are deliberately left as they are.
revoke all on public.matrix_chat_messages,
              public.matrix_chat_bans,
              public.matrix_chat_reactions,
              public.matrix_chat_comments,
              public.matrix_polls,
              public.matrix_poll_votes,
              public.matrix_game_matches
  from anon;
grant select, insert, delete on public.matrix_chat_messages to authenticated;
grant select, insert, update, delete on public.matrix_chat_bans to authenticated;
grant select, insert, delete on public.matrix_chat_reactions to authenticated;
grant select, insert, delete on public.matrix_chat_comments to authenticated;
grant select, insert, update, delete on public.matrix_polls to authenticated;
grant select, insert, update, delete on public.matrix_poll_votes to authenticated;
grant select, insert, delete on public.matrix_game_matches to authenticated;

-- ----------------------------------------------------------------------------
-- 7) Storage bucket for attachments: matrix-media
--    Public bucket (attachment_url is shown directly), 25 MB per file,
--    image/video/audio/pdf only. Upload path convention: <user_id>/<filename>
--    NOTE: on re-run this refreshes public/limit/mime settings of the bucket.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'matrix-media', 'matrix-media', true, 26214400,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm',
    'audio/mpeg', 'audio/ogg', 'audio/wav',
    'application/pdf'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Signed-in users can list/read via API; public URLs work without a policy.
drop policy if exists matrix_media_read on storage.objects;
create policy matrix_media_read on storage.objects
  for select to authenticated
  using (bucket_id = 'matrix-media');

-- Upload only into your own <user_id>/ folder, and not while banned.
drop policy if exists matrix_media_insert_own on storage.objects;
create policy matrix_media_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'matrix-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and not public.matrix_is_banned()
  );

drop policy if exists matrix_media_update_own on storage.objects;
create policy matrix_media_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'matrix-media'
    and ((storage.foldername(name))[1] = auth.uid()::text
         or public.matrix_is_admin())
  )
  with check (
    bucket_id = 'matrix-media'
    and ((storage.foldername(name))[1] = auth.uid()::text
         or public.matrix_is_admin())
  );

drop policy if exists matrix_media_delete_own on storage.objects;
create policy matrix_media_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'matrix-media'
    and ((storage.foldername(name))[1] = auth.uid()::text
         or public.matrix_is_admin())
  );

-- ----------------------------------------------------------------------------
-- 8) Realtime: add tables to the supabase_realtime publication if missing.
--    Guarded per table => idempotent; a missing publication is skipped.
--    REPLICA IDENTITY FULL so DELETE events carry the old row (id/room).
-- ----------------------------------------------------------------------------
alter table public.matrix_chat_messages replica identity full;
alter table public.matrix_chat_reactions replica identity full;
alter table public.matrix_chat_comments replica identity full;
alter table public.matrix_poll_votes replica identity full;

do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication
                 where pubname = 'supabase_realtime') then
    raise notice 'MATRIX: supabase_realtime publication not found; realtime step skipped.';
    return;
  end if;
  foreach t in array array[
    'matrix_chat_messages', 'matrix_chat_bans', 'profiles',
    'matrix_chat_reactions', 'matrix_chat_comments',
    'matrix_polls', 'matrix_poll_votes', 'matrix_game_matches'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

commit;

-- End of migration. Verify with the queries in TEST.md (section: after apply).
