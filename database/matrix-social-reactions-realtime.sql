create or replace function private.matrix_social_broadcast_group_reaction()
returns trigger language plpgsql security definer set search_path=''
as $body$
declare v_group_id uuid; v_message_id uuid;
begin
 v_message_id:=coalesce(new.message_id,old.message_id);
 select group_id into v_group_id from public.matrix_social_messages where id=v_message_id;
 if v_group_id is not null then
  perform realtime.broadcast_changes('matrix-social-group:'||v_group_id::text,'REACTION',tg_op,tg_table_name,tg_table_schema,new,old);
 end if;
 return null;
end;
$body$;
revoke all on function private.matrix_social_broadcast_group_reaction() from public,anon,authenticated;
drop trigger if exists matrix_social_broadcast_group_reaction_after_change on public.matrix_social_reactions;
create trigger matrix_social_broadcast_group_reaction_after_change
after insert or update or delete on public.matrix_social_reactions
for each row execute function private.matrix_social_broadcast_group_reaction();

create or replace function private.matrix_social_broadcast_dm_reaction()
returns trigger language plpgsql security definer set search_path=''
as $body$
declare v_thread_id uuid; v_message_id uuid;
begin
 v_message_id:=coalesce(new.message_id,old.message_id);
 select thread_id into v_thread_id from public.matrix_social_dm_messages where id=v_message_id;
 if v_thread_id is not null then
  perform realtime.broadcast_changes('matrix-social-dm:'||v_thread_id::text,'REACTION',tg_op,tg_table_name,tg_table_schema,new,old);
 end if;
 return null;
end;
$body$;
revoke all on function private.matrix_social_broadcast_dm_reaction() from public,anon,authenticated;
drop trigger if exists matrix_social_broadcast_dm_reaction_after_change on public.matrix_social_dm_reactions;
create trigger matrix_social_broadcast_dm_reaction_after_change
after insert or update or delete on public.matrix_social_dm_reactions
for each row execute function private.matrix_social_broadcast_dm_reaction();
