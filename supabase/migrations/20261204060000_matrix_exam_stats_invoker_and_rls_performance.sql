-- Keep public exam discussion statistics aggregate-only without exposing a SECURITY DEFINER view.
-- The private SECURITY DEFINER helper returns counts only; the public view runs as invoker.
begin;

create or replace function private.matrix_exam_post_stats_data()
returns table (
  exam_id uuid,
  likes integer,
  loves integer,
  claps integer,
  fires integer,
  comments integer,
  shares integer
)
language sql
stable
security definer
set search_path = pg_catalog, public, private, pg_temp
as $function$
  select
    e.id as exam_id,
    count(r.id) filter (where r.reaction = 'like')::integer as likes,
    count(r.id) filter (where r.reaction = 'love')::integer as loves,
    count(r.id) filter (where r.reaction = 'clap')::integer as claps,
    count(r.id) filter (where r.reaction = 'fire')::integer as fires,
    (select count(*)::integer from public.matrix_exam_post_comments c where c.exam_id = e.id) as comments,
    (select count(*)::integer from public.matrix_exam_post_shares s where s.exam_id = e.id) as shares
  from public.exams e
  left join public.matrix_exam_post_reactions r on r.exam_id = e.id
  where e.published = true
  group by e.id;
$function$;

revoke all on function private.matrix_exam_post_stats_data() from public, anon, authenticated;
grant usage on schema private to anon, authenticated;
grant execute on function private.matrix_exam_post_stats_data() to anon, authenticated;

create or replace view public.matrix_exam_post_stats
with (security_invoker = true)
as
select * from private.matrix_exam_post_stats_data();

revoke all on public.matrix_exam_post_stats from public;
grant select on public.matrix_exam_post_stats to anon, authenticated;

-- Evaluate auth helpers once per statement instead of once per row.
alter policy "Members create own comment reactions" on public.matrix_exam_post_comment_reactions
  with check ((select auth.uid()) = user_id);
alter policy "Members read own comment reactions" on public.matrix_exam_post_comment_reactions
  using ((select auth.uid()) = user_id);
alter policy "Members update own comment reactions" on public.matrix_exam_post_comment_reactions
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Members create own exam post comments" on public.matrix_exam_post_comments
  with check (
    (select auth.uid()) = user_id
    and not (select private.matrix_is_exam_comment_banned((select auth.uid())))
  );
alter policy "Public can read exam post comments" on public.matrix_exam_post_comments
  using (
    moderation_status = 'approved'
    or (select auth.uid()) = user_id
    or (select private.is_matrix_admin())
  );
alter policy "Members update own exam post comments" on public.matrix_exam_post_comments
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Merge the two equivalent DELETE policies to avoid redundant permissive-policy evaluation.
drop policy if exists "Admins remove any exam post comments" on public.matrix_exam_post_comments;
drop policy if exists "Members remove own exam post comments" on public.matrix_exam_post_comments;
create policy "Members and admins remove exam post comments"
  on public.matrix_exam_post_comments
  for delete to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_matrix_admin())
  );

alter policy "Members create own exam post reactions" on public.matrix_exam_post_reactions
  with check ((select auth.uid()) = user_id);
alter policy "Members read own exam post reactions" on public.matrix_exam_post_reactions
  using ((select auth.uid()) = user_id);
alter policy "Members remove own exam post reactions" on public.matrix_exam_post_reactions
  using ((select auth.uid()) = user_id);
alter policy "Members update own exam post reactions" on public.matrix_exam_post_reactions
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter policy "Members create own exam post shares" on public.matrix_exam_post_shares
  with check ((select auth.uid()) = user_id);
alter policy "Members read own exam post shares" on public.matrix_exam_post_shares
  using ((select auth.uid()) = user_id);

commit;
