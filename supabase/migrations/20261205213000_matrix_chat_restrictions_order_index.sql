-- Keep the admin's active chat restriction queue efficient and deterministic.
create index if not exists matrix_chat_restrictions_banned_until_user_id_idx
  on public.matrix_chat_restrictions (banned_until desc, user_id asc)
  where banned_until is not null;
