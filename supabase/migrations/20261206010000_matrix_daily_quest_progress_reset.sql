-- Reset only the requesting student's MATRIX daily-quest progress.
create or replace function public.matrix_reset_daily_quest_progress(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_role text; v_ledger bigint := 0; v_attempts bigint := 0; v_notifications bigint := 0;
begin
 if p_user_id is null then raise exception 'Invalid user.'; end if;
 select role into v_role from public.profiles where id=p_user_id;
 if v_role is distinct from 'student' then raise exception 'Only student progress can be reset.'; end if;
 delete from public.matrix_quest_point_ledger where user_id=p_user_id; get diagnostics v_ledger=row_count;
 delete from public.matrix_daily_quest_attempts where user_id=p_user_id; get diagnostics v_attempts=row_count;
 delete from public.matrix_daily_quest_notifications where user_id=p_user_id; get diagnostics v_notifications=row_count;
 delete from public.matrix_quest_progress where user_id=p_user_id;
 return jsonb_build_object('success',true,'ledger_rows_removed',v_ledger,'attempt_rows_removed',v_attempts,'notification_rows_removed',v_notifications,'handle_preserved',true);
end; $$;
revoke all on function public.matrix_reset_daily_quest_progress(uuid) from public, anon, authenticated;
grant execute on function public.matrix_reset_daily_quest_progress(uuid) to service_role;
