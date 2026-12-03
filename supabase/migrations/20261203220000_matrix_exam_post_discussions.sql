-- MATRIX exam-post discussions: threaded replies, reactions, admin moderation and safe aggregate counters.
alter table public.matrix_exam_post_comments
  add column if not exists parent_id uuid references public.matrix_exam_post_comments(id) on delete cascade;
alter table public.matrix_exam_post_comments
  add column if not exists author_is_admin boolean not null default false;
grant select (parent_id,author_is_admin) on public.matrix_exam_post_comments to anon,authenticated;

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
drop policy if exists "Anon read comment reaction values" on public.matrix_exam_post_comment_reactions;
create policy "Anon read comment reaction values" on public.matrix_exam_post_comment_reactions
  for select to anon using (true);
create policy "Members read own comment reactions" on public.matrix_exam_post_comment_reactions
  for select to authenticated using (auth.uid()=user_id);
drop policy if exists "Members remove own comment reactions" on public.matrix_exam_post_comment_reactions;
create policy "Members remove own comment reactions" on public.matrix_exam_post_comment_reactions
  for delete to authenticated using (auth.uid()=user_id or private.is_matrix_admin());
drop policy if exists "Members update own comment reactions" on public.matrix_exam_post_comment_reactions;
create policy "Members update own comment reactions" on public.matrix_exam_post_comment_reactions
  for update to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id);
revoke select on public.matrix_exam_post_comment_reactions from anon,authenticated;
grant select (comment_id,reaction) on public.matrix_exam_post_comment_reactions to anon,authenticated;
grant select (user_id) on public.matrix_exam_post_comment_reactions to authenticated;
grant insert,update,delete on public.matrix_exam_post_comment_reactions to authenticated;

create table if not exists public.matrix_exam_post_comment_reaction_counts (
  comment_id uuid not null references public.matrix_exam_post_comments(id) on delete cascade,
  reaction text not null check (reaction in ('like','love','clap','fire')),
  reaction_count integer not null default 0 check (reaction_count >= 0),
  primary key(comment_id,reaction)
);
alter table public.matrix_exam_post_comment_reaction_counts enable row level security;
drop policy if exists "Public read comment reaction counts" on public.matrix_exam_post_comment_reaction_counts;
create policy "Public read comment reaction counts" on public.matrix_exam_post_comment_reaction_counts
  for select to anon,authenticated using (true);
grant select on public.matrix_exam_post_comment_reaction_counts to anon,authenticated;

create or replace function private.matrix_sync_exam_comment_reaction_counts()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if tg_op='INSERT' then
    insert into public.matrix_exam_post_comment_reaction_counts(comment_id,reaction,reaction_count)
    values(new.comment_id,new.reaction,1)
    on conflict(comment_id,reaction) do update
      set reaction_count=public.matrix_exam_post_comment_reaction_counts.reaction_count+1;
    return new;
  elsif tg_op='DELETE' then
    update public.matrix_exam_post_comment_reaction_counts
      set reaction_count=reaction_count-1
      where comment_id=old.comment_id and reaction=old.reaction and reaction_count>0;
    delete from public.matrix_exam_post_comment_reaction_counts
      where comment_id=old.comment_id and reaction=old.reaction and reaction_count<=0;
    return old;
  elsif tg_op='UPDATE' and (new.comment_id<>old.comment_id or new.reaction<>old.reaction) then
    update public.matrix_exam_post_comment_reaction_counts
      set reaction_count=reaction_count-1
      where comment_id=old.comment_id and reaction=old.reaction and reaction_count>0;
    delete from public.matrix_exam_post_comment_reaction_counts
      where comment_id=old.comment_id and reaction=old.reaction and reaction_count<=0;
    insert into public.matrix_exam_post_comment_reaction_counts(comment_id,reaction,reaction_count)
    values(new.comment_id,new.reaction,1)
    on conflict(comment_id,reaction) do update
      set reaction_count=public.matrix_exam_post_comment_reaction_counts.reaction_count+1;
    return new;
  end if;
  return new;
end;
$$;
drop trigger if exists matrix_exam_comment_reaction_counts_sync on public.matrix_exam_post_comment_reactions;
create trigger matrix_exam_comment_reaction_counts_sync
  after insert or update or delete on public.matrix_exam_post_comment_reactions
  for each row execute function private.matrix_sync_exam_comment_reaction_counts();

insert into public.matrix_exam_post_comment_reaction_counts(comment_id,reaction,reaction_count)
select comment_id,reaction,count(*)::integer
from public.matrix_exam_post_comment_reactions
group by comment_id,reaction
on conflict(comment_id,reaction) do update set reaction_count=excluded.reaction_count;

drop view if exists public.matrix_exam_post_comment_reaction_stats;
drop function if exists public.matrix_my_exam_comment_reactions(uuid[]);

drop policy if exists "Admins remove any exam post comments" on public.matrix_exam_post_comments;
create policy "Admins remove any exam post comments" on public.matrix_exam_post_comments
  for delete to authenticated using (private.is_matrix_admin());
