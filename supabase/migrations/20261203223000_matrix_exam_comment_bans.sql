-- Admin-only temporary comment bans for MATRIX exam discussions.
create table if not exists public.matrix_exam_comment_bans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  banned_until timestamptz not null,
  reason text not null default 'مخالفة قواعد النقاش',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.matrix_exam_comment_bans enable row level security;
revoke all on public.matrix_exam_comment_bans from anon,authenticated;
drop policy if exists "Admins manage exam comment bans" on public.matrix_exam_comment_bans;
create policy "Admins manage exam comment bans" on public.matrix_exam_comment_bans
  for all to authenticated using (private.is_matrix_admin()) with check (private.is_matrix_admin());

create or replace function private.matrix_is_exam_comment_banned(p_user_id uuid)
returns boolean language sql stable security definer
set search_path=public,private,pg_temp
as $$
  select exists(select 1 from public.matrix_exam_comment_bans b
    where b.user_id=p_user_id and b.banned_until>now());
$$;
revoke all on function private.matrix_is_exam_comment_banned(uuid) from public,anon;
grant execute on function private.matrix_is_exam_comment_banned(uuid) to authenticated;

drop policy if exists "Members create own exam post comments" on public.matrix_exam_post_comments;
create policy "Members create own exam post comments"
  on public.matrix_exam_post_comments for insert to authenticated
  with check (auth.uid()=user_id and not private.matrix_is_exam_comment_banned(auth.uid()));

create or replace function public.matrix_admin_ban_exam_comment_author(p_comment_id uuid,p_hours integer default 24)
returns timestamptz language plpgsql security definer
set search_path=public,private,pg_temp
as $$
declare v_user_id uuid; v_until timestamptz;
begin
  if not private.is_matrix_admin() then raise exception 'Only MATRIX administrators can moderate commenters'; end if;
  if p_hours is null or p_hours<1 or p_hours>720 then raise exception 'Ban duration must be between 1 and 720 hours'; end if;
  select user_id into v_user_id from public.matrix_exam_post_comments where id=p_comment_id;
  if v_user_id is null then raise exception 'Comment not found'; end if;
  if v_user_id=auth.uid() then raise exception 'You cannot ban your own account from comments'; end if;
  v_until:=now()+make_interval(hours=>p_hours);
  insert into public.matrix_exam_comment_bans(user_id,banned_until,reason,created_by)
  values(v_user_id,v_until,'إيقاف من إدارة تعليقات امتحانات MATRIX',auth.uid())
  on conflict(user_id) do update set banned_until=excluded.banned_until,reason=excluded.reason,created_by=excluded.created_by,created_at=now();
  return v_until;
end;
$$;
revoke all on function public.matrix_admin_ban_exam_comment_author(uuid,integer) from public,anon;
grant execute on function public.matrix_admin_ban_exam_comment_author(uuid,integer) to authenticated;
