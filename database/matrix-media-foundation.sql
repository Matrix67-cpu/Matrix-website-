-- MATRIX MEDIA feed, username sign-in lookup, and expanded community directory.
create table if not exists public.matrix_social_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default '',
  body text not null,
  post_kind text not null default 'update' check (post_kind in ('announcement','update','question','resource')),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint matrix_social_post_content check (char_length(btrim(body)) between 1 and 10000 and char_length(title) <= 180)
);
create index if not exists matrix_social_posts_feed_idx on public.matrix_social_posts(is_pinned desc, created_at desc) where deleted_at is null;

create table if not exists public.matrix_social_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.matrix_social_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists matrix_social_post_comments_feed_idx on public.matrix_social_post_comments(post_id, created_at asc) where deleted_at is null;

create table if not exists public.matrix_social_post_reactions (
  post_id uuid not null references public.matrix_social_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key(post_id,user_id,emoji)
);

alter table public.matrix_social_posts enable row level security;
alter table public.matrix_social_post_comments enable row level security;
alter table public.matrix_social_post_reactions enable row level security;
grant select, insert, update, delete on public.matrix_social_posts to authenticated;
grant select, insert, update, delete on public.matrix_social_post_comments to authenticated;
grant select, insert, delete on public.matrix_social_post_reactions to authenticated;

drop policy if exists matrix_social_posts_read on public.matrix_social_posts;
create policy matrix_social_posts_read on public.matrix_social_posts for select to authenticated using (deleted_at is null);
drop policy if exists matrix_social_posts_publish on public.matrix_social_posts;
create policy matrix_social_posts_publish on public.matrix_social_posts for insert to authenticated with check (author_id=(select auth.uid()) and (select private.is_matrix_social_moderator()));
drop policy if exists matrix_social_posts_update on public.matrix_social_posts;
create policy matrix_social_posts_update on public.matrix_social_posts for update to authenticated using ((select private.is_matrix_social_moderator())) with check ((select private.is_matrix_social_moderator()));
drop policy if exists matrix_social_posts_delete on public.matrix_social_posts;
create policy matrix_social_posts_delete on public.matrix_social_posts for delete to authenticated using ((select private.is_matrix_social_moderator()));

drop policy if exists matrix_social_post_comments_read on public.matrix_social_post_comments;
create policy matrix_social_post_comments_read on public.matrix_social_post_comments for select to authenticated using (deleted_at is null);
drop policy if exists matrix_social_post_comments_insert on public.matrix_social_post_comments;
create policy matrix_social_post_comments_insert on public.matrix_social_post_comments for insert to authenticated with check (author_id=(select auth.uid()) and exists(select 1 from public.matrix_social_posts p where p.id=post_id and p.deleted_at is null));
drop policy if exists matrix_social_post_comments_update on public.matrix_social_post_comments;
create policy matrix_social_post_comments_update on public.matrix_social_post_comments for update to authenticated using (author_id=(select auth.uid()) or (select private.is_matrix_social_moderator())) with check (author_id=(select auth.uid()) or (select private.is_matrix_social_moderator()));
drop policy if exists matrix_social_post_comments_delete on public.matrix_social_post_comments;
create policy matrix_social_post_comments_delete on public.matrix_social_post_comments for delete to authenticated using (author_id=(select auth.uid()) or (select private.is_matrix_social_moderator()));

drop policy if exists matrix_social_post_reactions_read on public.matrix_social_post_reactions;
create policy matrix_social_post_reactions_read on public.matrix_social_post_reactions for select to authenticated using (true);
drop policy if exists matrix_social_post_reactions_manage on public.matrix_social_post_reactions;
create policy matrix_social_post_reactions_manage on public.matrix_social_post_reactions for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()) and exists(select 1 from public.matrix_social_posts p where p.id=post_id and p.deleted_at is null));

create or replace function public.matrix_social_email_for_username(p_username text)
returns text language sql stable security definer set search_path=''
as $$
  select u.email from auth.users u
  join public.matrix_social_profiles p on p.user_id=u.id
  where p.username_key=lower(btrim(coalesce(p_username,''))) limit 1
$$;
revoke all on function public.matrix_social_email_for_username(text) from public, anon, authenticated;
grant execute on function public.matrix_social_email_for_username(text) to service_role;

insert into public.matrix_social_groups(slug,name,description,group_kind,is_joinable,allow_member_posts) values
 ('exam-prep','Exam Preparation','مراجعة جماعية واستعداد للامتحانات','study',true,true),
 ('first-year','First Year','مساحة مخصصة لطلاب الفرقة الأولى','study',true,true),
 ('second-year','Second Year','مساحة مخصصة لطلاب الفرقة الثانية','study',true,true),
 ('third-year','Third Year','مساحة مخصصة لطلاب الفرقة الثالثة','study',true,true),
 ('fourth-year','Fourth Year','مساحة مخصصة لطلاب الفرقة الرابعة','study',true,true),
 ('student-help','Student Help Desk','مساعدة الزملاء والإجابة عن الاستفسارات','community',true,true),
 ('study-partners','Study Partners','كوّن فريق مذاكرة وابحث عن زملاء','study',true,true),
 ('projects','Projects & Teams','المشروعات والأنشطة والعمل الجماعي','community',true,true),
 ('ideas','Ideas & Suggestions','اقتراحات تطوير MATRIX ومناقشتها','community',true,true),
 ('general-talk','Community Lounge','نقاشات واهتمامات خارج الدراسة','community',true,true),
 ('resources-sharing','Files & Resources','تبادل الملفات والمراجع والروابط المفيدة','study',true,true),
 ('important-notices','Important Notices','تنبيهات مهمة من فريق MATRIX','announcements',true,false)
on conflict (slug) do update set name=excluded.name,description=excluded.description,group_kind=excluded.group_kind,is_joinable=excluded.is_joinable,allow_member_posts=excluded.allow_member_posts;
