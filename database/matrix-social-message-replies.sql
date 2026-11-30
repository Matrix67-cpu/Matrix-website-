alter table public.matrix_social_dm_messages
  add column if not exists reply_to uuid references public.matrix_social_dm_messages(id) on delete set null;

create or replace function private.matrix_social_validate_group_reply()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.reply_to is not null and not exists (
    select 1 from public.matrix_social_messages parent
    where parent.id=new.reply_to and parent.group_id=new.group_id
  ) then
    raise exception 'Reply target must belong to the same community';
  end if;
  return new;
end;
$function$;

drop trigger if exists matrix_social_validate_group_reply_before_write on public.matrix_social_messages;
create trigger matrix_social_validate_group_reply_before_write
before insert or update of reply_to on public.matrix_social_messages
for each row execute function private.matrix_social_validate_group_reply();

create or replace function private.matrix_social_validate_dm_reply()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.reply_to is not null and not exists (
    select 1 from public.matrix_social_dm_messages parent
    where parent.id=new.reply_to and parent.thread_id=new.thread_id
  ) then
    raise exception 'Reply target must belong to the same conversation';
  end if;
  return new;
end;
$function$;

drop trigger if exists matrix_social_validate_dm_reply_before_write on public.matrix_social_dm_messages;
create trigger matrix_social_validate_dm_reply_before_write
before insert or update of reply_to on public.matrix_social_dm_messages
for each row execute function private.matrix_social_validate_dm_reply();