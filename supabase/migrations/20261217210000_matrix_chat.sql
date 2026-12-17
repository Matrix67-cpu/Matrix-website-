-- MATRIX Chat phase 1 (NOT auto-applied; run manually in Supabase SQL Editor)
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
alter table public.matrix_chat_messages enable row level security;
alter table public.matrix_chat_bans enable row level security;
create policy chat_read_authenticated on public.matrix_chat_messages
  for select to authenticated using (true);
create policy chat_insert_own_not_banned on public.matrix_chat_messages
  for insert to authenticated with check (
    user_id = auth.uid()
    and not exists (select 1 from public.matrix_chat_bans b
      where b.user_id = auth.uid() and b.banned_until > now())
  );
create policy chat_delete_own on public.matrix_chat_messages
  for delete to authenticated using (user_id = auth.uid());
create policy bans_read_own on public.matrix_chat_bans
  for select to authenticated using (user_id = auth.uid());
-- Admin delete/ban policies: add after confirming profiles role column name.
