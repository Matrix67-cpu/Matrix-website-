alter table public.matrix_support_messages
  drop constraint if exists matrix_support_messages_body_check;

alter table public.matrix_support_messages
  add constraint matrix_support_messages_body_check
  check (char_length(body) >= 1 and char_length(body) <= 6000);
