-- MATRIX AI moderation for exam-post comments. Existing comments remain approved.
alter table public.matrix_exam_post_comments
  add column if not exists moderation_status text not null default 'approved'
  check (moderation_status in ('approved','pending','warning','rejected'));
alter table public.matrix_exam_post_comments add column if not exists moderated_at timestamptz;
grant select (moderation_status) on public.matrix_exam_post_comments to anon,authenticated;

drop policy if exists "Public can read exam post comments" on public.matrix_exam_post_comments;
create policy "Public can read exam post comments" on public.matrix_exam_post_comments
  for select to anon,authenticated
  using (moderation_status='approved' or auth.uid()=user_id or private.is_matrix_admin());

create or replace function private.matrix_set_exam_comment_moderation()
returns trigger language plpgsql security definer set search_path=public,private,pg_temp as $$
begin
  if private.is_matrix_admin() then new.moderation_status:='approved';new.moderated_at:=now();
  else new.moderation_status:='pending';new.moderated_at:=null;end if;
  return new;
end; $$;
drop trigger if exists matrix_exam_comment_moderation_insert on public.matrix_exam_post_comments;
create trigger matrix_exam_comment_moderation_insert before insert on public.matrix_exam_post_comments
  for each row execute function private.matrix_set_exam_comment_moderation();

create or replace function private.matrix_guard_exam_comment_moderation()
returns trigger language plpgsql security definer set search_path=public,private,pg_temp as $$
begin
  if new.moderation_status is distinct from old.moderation_status
    and not private.is_matrix_admin() and coalesce(auth.role(),'')<>'service_role' then
    raise exception 'Only MATRIX moderation services can change comment status';
  end if;
  return new;
end; $$;
drop trigger if exists matrix_exam_comment_moderation_guard on public.matrix_exam_post_comments;
create trigger matrix_exam_comment_moderation_guard before update on public.matrix_exam_post_comments
  for each row execute function private.matrix_guard_exam_comment_moderation();

create table if not exists public.matrix_exam_comment_moderation_log (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.matrix_exam_post_comments(id) on delete cascade,
  decision text not null check (decision in ('approved','warning','pending','rejected')),
  reason text,confidence numeric(4,3) check (confidence is null or (confidence>=0 and confidence<=1)),
  model text,created_at timestamptz not null default now()
);
alter table public.matrix_exam_comment_moderation_log enable row level security;
revoke all on public.matrix_exam_comment_moderation_log from anon,authenticated;
drop policy if exists "Admins read comment moderation log" on public.matrix_exam_comment_moderation_log;
create policy "Admins read comment moderation log" on public.matrix_exam_comment_moderation_log
  for select to authenticated using (private.is_matrix_admin());

create or replace function public.matrix_admin_review_exam_comment(p_comment_id uuid,p_approved boolean)
returns boolean language plpgsql security definer set search_path=public,private,pg_temp as $$
begin
  if not private.is_matrix_admin() then raise exception 'Only MATRIX administrators can review comments'; end if;
  update public.matrix_exam_post_comments set moderation_status=case when p_approved then 'approved' else 'rejected' end,moderated_at=now() where id=p_comment_id;
  if not found then raise exception 'Comment not found'; end if;
  if not p_approved then delete from public.matrix_exam_post_comments where id=p_comment_id; end if;
  return true;
end; $$;
revoke all on function public.matrix_admin_review_exam_comment(uuid,boolean) from public,anon;
grant execute on function public.matrix_admin_review_exam_comment(uuid,boolean) to authenticated;
