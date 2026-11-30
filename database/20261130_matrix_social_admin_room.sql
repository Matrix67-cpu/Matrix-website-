-- MATRIX Social: private admin-only group.
-- Students cannot see or join this group. Existing posts/messages are untouched.
begin;

insert into public.matrix_social_groups
  (slug,name,description,group_kind,is_joinable,allow_member_posts)
values
  ('admin-room','غرفة الإدارة','مساحة خاصة للتنسيق والمراسلة بين مالك MATRIX والأدمنز فقط.','community',false,true)
on conflict (slug) do update
set name=excluded.name,
    description=excluded.description,
    is_joinable=false,
    allow_member_posts=true;

drop policy if exists matrix_social_groups_read on public.matrix_social_groups;
create policy matrix_social_groups_read
  on public.matrix_social_groups for select to authenticated
  using (
    archived_at is null
    and (slug <> 'admin-room' or (select private.is_matrix_social_moderator()))
  );

insert into public.matrix_social_members(group_id,user_id)
select g.id,p.id
from public.matrix_social_groups g
cross join public.profiles p
where g.slug='admin-room'
  and (p.role='admin' or p.id='6174e3fa-1772-4942-8118-bdf87df28e65'::uuid
       or exists(select 1 from public.matrix_social_moderators m where m.user_id=p.id))
on conflict (group_id,user_id) do nothing;

create or replace function private.matrix_social_sync_admin_room_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_group_id uuid;
  v_user_id uuid;
  v_is_admin boolean;
begin
  select id into v_group_id
  from public.matrix_social_groups
  where slug='admin-room';
  if v_group_id is null then
    if tg_op='DELETE' then return old; else return new; end if;
  end if;

  if tg_table_name='matrix_social_moderators' then
    if tg_op='DELETE' then v_user_id:=old.user_id; else v_user_id:=new.user_id; end if;
  else
    v_user_id:=new.id;
  end if;

  select
    exists(select 1 from public.profiles p where p.id=v_user_id and (p.role='admin' or p.id='6174e3fa-1772-4942-8118-bdf87df28e65'::uuid))
    or exists(select 1 from public.matrix_social_moderators m where m.user_id=v_user_id)
  into v_is_admin;

  if coalesce(v_is_admin,false) then
    insert into public.matrix_social_members(group_id,user_id)
    values(v_group_id,v_user_id)
    on conflict(group_id,user_id) do nothing;
  else
    delete from public.matrix_social_members
    where group_id=v_group_id and user_id=v_user_id;
  end if;

  if tg_op='DELETE' then return old; else return new; end if;
end;
$function$;

drop trigger if exists matrix_social_admin_room_sync_moderators on public.matrix_social_moderators;
create trigger matrix_social_admin_room_sync_moderators
after insert or delete on public.matrix_social_moderators
for each row execute function private.matrix_social_sync_admin_room_member();

drop trigger if exists matrix_social_admin_room_sync_profiles on public.profiles;
create trigger matrix_social_admin_room_sync_profiles
after insert or update of role on public.profiles
for each row execute function private.matrix_social_sync_admin_room_member();

commit;