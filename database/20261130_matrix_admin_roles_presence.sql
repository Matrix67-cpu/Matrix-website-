-- MATRIX: make database admin role authoritative for social moderation.
-- Add an admin-only directory RPC for accurate last-seen display.
-- Keep last_seen_at inaccessible to ordinary authenticated clients.

create or replace function private.is_matrix_social_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  ) or exists (
    select 1
    from public.matrix_social_moderators m
    where m.user_id = (select auth.uid())
  );
$function$;

create or replace function private.matrix_social_list_directory()
returns table(user_id uuid, username text, display_mode text, member_role text)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    sp.user_id,
    sp.username,
    sp.display_mode,
    case
      when sp.user_id = '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then 'owner'
      when exists (select 1 from public.profiles p where p.id = sp.user_id and p.role = 'admin')
        or exists (select 1 from public.matrix_social_moderators sm where sm.user_id = sp.user_id) then 'admin'
      else 'student'
    end as member_role
  from public.matrix_social_profiles sp
  where (select private.is_matrix_social_moderator());
$function$;

create or replace function private.matrix_social_touch_presence(p_online boolean)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_seen timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  update public.matrix_social_profiles
  set last_seen_at = now(),
      updated_at = now()
  where user_id = (select auth.uid());
  if not found then
    raise exception 'MATRIX profile not found';
  end if;
  select last_seen_at into v_seen
  from public.matrix_social_profiles
  where user_id = (select auth.uid());
  return v_seen;
end;
$function$;

create or replace function public.matrix_social_admin_directory_presence()
returns table(
  user_id uuid,
  username text,
  display_mode text,
  member_role text,
  last_seen_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    sp.user_id,
    sp.username,
    sp.display_mode,
    case
      when sp.user_id = '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid then 'owner'
      when exists (select 1 from public.profiles p where p.id = sp.user_id and p.role = 'admin')
        or exists (select 1 from public.matrix_social_moderators sm where sm.user_id = sp.user_id) then 'admin'
      else 'student'
    end as member_role,
    sp.last_seen_at
  from public.matrix_social_profiles sp
  where (select auth.uid()) is not null
    and (select private.is_matrix_social_moderator());
$function$;

revoke all on function public.matrix_social_admin_directory_presence() from public, anon;
grant execute on function public.matrix_social_admin_directory_presence() to authenticated;

revoke select on table public.matrix_social_profiles from authenticated;
grant select (
  user_id, username, username_key, display_mode,
  created_at, updated_at, avatar_url, cover_url
) on table public.matrix_social_profiles to authenticated;
