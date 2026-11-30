-- Per-user group opt-outs so a member can leave a joinable group without being auto-added again.
create table if not exists public.matrix_social_group_optouts (
  user_id uuid not null references auth.users(id) on delete cascade,
  group_id uuid not null references public.matrix_social_groups(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, group_id)
);
alter table public.matrix_social_group_optouts enable row level security;
grant select, insert, delete on public.matrix_social_group_optouts to authenticated;
drop policy if exists matrix_social_group_optouts_read_own on public.matrix_social_group_optouts;
create policy matrix_social_group_optouts_read_own on public.matrix_social_group_optouts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists matrix_social_group_optouts_insert_own on public.matrix_social_group_optouts;
create policy matrix_social_group_optouts_insert_own on public.matrix_social_group_optouts
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists matrix_social_group_optouts_delete_own on public.matrix_social_group_optouts;
create policy matrix_social_group_optouts_delete_own on public.matrix_social_group_optouts
  for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.matrix_social_group_optouts from anon;
