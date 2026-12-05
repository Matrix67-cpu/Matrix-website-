-- Restrict comment moderation RPCs to the trusted service role.
-- The Edge Function authenticates the admin JWT and passes the verified actor id.

create or replace function public.matrix_admin_moderate_exam_comment(
  p_comment_id uuid,
  p_action text,
  p_actor_id uuid,
  p_hours integer default 24
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'private', 'pg_temp'
as $function$
declare
  v_user_id uuid;
  v_until timestamptz;
begin
  if p_actor_id is null or not exists (
    select 1 from public.profiles
    where id = p_actor_id and role = 'admin'
  ) then
    raise exception 'Only MATRIX administrators can moderate commenters';
  end if;

  select user_id into v_user_id
  from public.matrix_exam_post_comments
  where id = p_comment_id
  for update;

  if not found then
    raise exception 'Comment not found';
  end if;

  if p_action = 'approve' then
    update public.matrix_exam_post_comments
      set moderation_status = 'approved', moderated_at = now()
      where id = p_comment_id;
    return jsonb_build_object('action', 'approved', 'user_id', v_user_id);
  elsif p_action = 'reject' then
    delete from public.matrix_exam_post_comments where id = p_comment_id;
    return jsonb_build_object('action', 'rejected', 'user_id', v_user_id);
  elsif p_action = 'ban' then
    if p_hours is null or p_hours < 1 or p_hours > 720 then
      raise exception 'Ban duration must be between 1 and 720 hours';
    end if;
    if v_user_id = p_actor_id then
      raise exception 'You cannot ban your own account from comments';
    end if;

    v_until := now() + make_interval(hours => p_hours);
    insert into public.matrix_exam_comment_bans(user_id, banned_until, reason, created_by)
    values (v_user_id, v_until, 'إيقاف من إدارة تعليقات امتحانات MATRIX', p_actor_id)
    on conflict (user_id) do update set
      banned_until = excluded.banned_until,
      reason = excluded.reason,
      created_by = excluded.created_by,
      created_at = now();

    delete from public.matrix_exam_post_comments where id = p_comment_id;
    return jsonb_build_object('action', 'banned', 'user_id', v_user_id, 'banned_until', v_until);
  else
    raise exception 'Unsupported moderation action';
  end if;
end;
$function$;

revoke all on function public.matrix_admin_ban_exam_comment_author(uuid, integer) from public, anon, authenticated;
revoke all on function public.matrix_admin_review_exam_comment(uuid, boolean) from public, anon, authenticated;
revoke all on function public.matrix_admin_moderate_exam_comment(uuid, text, uuid, integer) from public, anon, authenticated;
grant execute on function public.matrix_admin_moderate_exam_comment(uuid, text, uuid, integer) to service_role;
