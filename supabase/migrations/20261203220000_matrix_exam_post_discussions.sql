-- MATRIX exam-post discussion: replies, comment reactions, admin moderation and admin author badge.
alter table public.matrix_exam_post_comments
  add column if not exists parent_id uuid references public.matrix_exam_post_comments(id) on delete cascade;
alter table public.matrix_exam_post_comments
  add column if not exists author_is_admin boolean not null default false;

create table if not exists public.matrix_exam_post_comment_reactions (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.matrix_exam_post_comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null check (reaction in ('like','love','clap','fire')),
  created_at timestamptz not null default now(),
  unique(comment_id,user_id)
);
alter table public.matrix_exam_post_comment_reactions enable row level security;

drop policy if exists "Members create own comment reactions" on public.matrix_exam_post_comment_reactions;
create policy "Members create own comment reactions" on public.matrix_exam_post_comment_reactions
  for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "Members read comment reactions" on public.matrix_exam_post_comment_reactions;
drop policy if exists "Members read own comment reactions" on public.matrix_exam_post_comment_reactions;
drop policy if exists "Public read comment reaction values" on public.matrix_exam_post_comment_reactions;
create policy "Public read comment reaction values" on public.matrix_exam_post_comment_reactions
  for select to anon,authenticated using (true);
drop policy if exists "Members remove own comment reactions" on public.matrix_exam_post_comment_reactions;
create policy "Members remove own comment reactions" on public.matrix_exam_post_comment_reactions
  for delete to authenticated using (auth.uid()=user_id or private.is_matrix_admin());
drop policy if exists "Members update own comment reactions" on public.matrix_exam_post_comment_reactions;
create policy "Members update own comment reactions" on public.matrix_exam_post_comment_reactions
  for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);

revoke select on public.matrix_exam_post_comment_reactions from anon,authenticated;
grant select (comment_id,reaction) on public.matrix_exam_post_comment_reactions to anon,authenticated;
revoke select (user_id) on public.matrix_exam_post_comment_reactions from authenticated;
grant insert,update,delete on public.matrix_exam_post_comment_reactions to authenticated;
create or replace view public.matrix_exam_post_comment_reaction_stats with (security_invoker=true) as
select comment_id,reaction,count(*)::integer as reaction_count
from public.matrix_exam_post_comment_reactions
group by comment_id,reaction;
revoke all on public.matrix_exam_post_comment_reaction_stats from public;
grant select on public.matrix_exam_post_comment_reaction_stats to anon,authenticated;
create or replace function public.matrix_my_exam_comment_reactions(p_comment_ids uuid[])
returns table(comment_id uuid,reaction text)
language sql stable security definer
set search_path=public,pg_temp
as $
  select r.comment_id,r.reaction from public.matrix_exam_post_comment_reactions r
  where auth.uid() is not null and r.user_id=auth.uid()
    and r.comment_id=any(coalesce(p_comment_ids,'{}'::uuid[]));
$;
revoke all on function public.matrix_my_exam_comment_reactions(uuid[]) from public;
grant execute on function public.matrix_my_exam_comment_reactions(uuid[]) to authenticated;
grant select (parent_id,author_is_admin) on public.matrix_exam_post_comments to anon,authenticated;

drop policy if exists "Admins remove any exam post comments" on public.matrix_exam_post_comments;
create policy "Admins remove any exam post comments" on public.matrix_exam_post_comments
  for delete to authenticated using (private.is_matrix_admin());

create or replace function private.matrix_tag_exam_comment_author()
returns trigger language plpgsql security definer set search_path=public,private,pg_temp as $$
begin
  new.author_is_admin := private.is_matrix_admin();
  if new.parent_id is not null and not exists (
    select 1 from public.matrix_exam_post_comments parent
    where parent.id=new.parent_id and parent.exam_id=new.exam_id
  ) then
    raise exception 'Reply must belong to the same exam discussion';
  end if;
  return new;
end;
$$;
drop trigger if exists matrix_exam_comment_author_tag on public.matrix_exam_post_comments;
create trigger matrix_exam_comment_author_tag
  before insert on public.matrix_exam_post_comments
  for each row execute function private.matrix_tag_exam_comment_author();
