-- Stable keyset boundary for the admin member list's offset pagination.
create index if not exists profiles_created_at_id_admin_list_idx
  on public.profiles (created_at asc, id asc);
