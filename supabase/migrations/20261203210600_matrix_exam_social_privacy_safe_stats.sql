create or replace view public.matrix_exam_post_stats as
select e.id as exam_id,
 count(r.id) filter(where r.reaction='like')::integer as likes,
 count(r.id) filter(where r.reaction='love')::integer as loves,
 count(r.id) filter(where r.reaction='clap')::integer as claps,
 count(r.id) filter(where r.reaction='fire')::integer as fires,
 (select count(*)::integer from public.matrix_exam_post_comments c where c.exam_id=e.id) as comments,
 (select count(*)::integer from public.matrix_exam_post_shares s where s.exam_id=e.id) as shares
from public.exams e
left join public.matrix_exam_post_reactions r on r.exam_id=e.id
where e.published=true
group by e.id;
revoke all on public.matrix_exam_post_stats from public;
grant select on public.matrix_exam_post_stats to anon,authenticated;
drop policy if exists "Public can read exam post reactions" on public.matrix_exam_post_reactions;
drop policy if exists "Members read own exam post reactions" on public.matrix_exam_post_reactions;
create policy "Members read own exam post reactions" on public.matrix_exam_post_reactions for select to authenticated using(auth.uid()=user_id);
revoke select on public.matrix_exam_post_reactions from anon,authenticated;
grant select(exam_id,user_id,reaction) on public.matrix_exam_post_reactions to authenticated;
drop policy if exists "Public can read exam post shares" on public.matrix_exam_post_shares;
drop policy if exists "Members read own exam post shares" on public.matrix_exam_post_shares;
create policy "Members read own exam post shares" on public.matrix_exam_post_shares for select to authenticated using(auth.uid()=user_id);
revoke select on public.matrix_exam_post_shares from anon,authenticated;
grant select(exam_id,user_id) on public.matrix_exam_post_shares to authenticated;
revoke select on public.matrix_exam_post_comments from anon,authenticated;
grant select(id,exam_id,body,created_at) on public.matrix_exam_post_comments to anon,authenticated;