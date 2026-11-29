-- MATRIX assistant: admin trash, soft-delete privacy, and automatic spam timeout.
-- Applied to project zlsmtkesrwwibhgmmmta on 2026-11-29.

alter table public.matrix_support_threads
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references public.profiles(id) on delete set null;

create index if not exists matrix_support_threads_deleted_by_idx
  on public.matrix_support_threads(deleted_by);
create index if not exists matrix_support_threads_deleted_at_updated_at_idx
  on public.matrix_support_threads(deleted_at, updated_at desc);

alter table public.matrix_chat_violations
  drop constraint if exists matrix_chat_violations_category_check;
alter table public.matrix_chat_violations
  add constraint matrix_chat_violations_category_check
  check (category = any (array['off_topic'::text,'abusive'::text,'spam'::text]));

drop policy if exists matrix_support_threads_read_owner_or_admin
  on public.matrix_support_threads;
create policy matrix_support_threads_read_owner_or_admin
  on public.matrix_support_threads for select to authenticated
  using (
    (((select auth.uid()) = user_id) and deleted_at is null)
    or (select private.is_matrix_admin())
  );

drop policy if exists matrix_support_threads_delete_admin
  on public.matrix_support_threads;
create policy matrix_support_threads_delete_admin
  on public.matrix_support_threads for delete to authenticated
  using ((select private.is_matrix_admin()));

create or replace function private.enforce_matrix_chat_spam_ban()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare recent_spam_count integer;
begin
  if new.category <> 'spam' then return new; end if;
  if new.user_id is distinct from (select auth.uid()) then return new; end if;

  select count(*) into recent_spam_count
  from public.matrix_chat_violations v
  where v.user_id = new.user_id
    and v.category = 'spam'
    and v.created_at >= pg_catalog.now() - interval '10 minutes';

  if recent_spam_count >= 3 then
    insert into public.matrix_chat_restrictions
      (user_id,banned_until,reason,updated_by,updated_at)
    values
      (new.user_id,pg_catalog.now() + interval '1 hour',
       'إيقاف تلقائي لمدة ساعة بسبب تكرار الرسائل المزعجة',null,pg_catalog.now())
    on conflict (user_id) do update
      set banned_until=excluded.banned_until,
          reason=excluded.reason,
          updated_by=null,
          updated_at=excluded.updated_at;
  end if;
  return new;
end;
$$;

drop trigger if exists matrix_chat_spam_ban_after_violation
  on public.matrix_chat_violations;
create trigger matrix_chat_spam_ban_after_violation
  after insert on public.matrix_chat_violations
  for each row execute function private.enforce_matrix_chat_spam_ban();

-- Keep the admin inbox ordered by the most recently active conversation.
create or replace function private.touch_matrix_support_thread_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.matrix_support_threads
  set updated_at = new.created_at
  where id = new.thread_id;
  return new;
end;
$$;

drop trigger if exists matrix_support_message_touch_thread
  on public.matrix_support_messages;
create trigger matrix_support_message_touch_thread
  after insert on public.matrix_support_messages
  for each row execute function private.touch_matrix_support_thread_updated_at();
