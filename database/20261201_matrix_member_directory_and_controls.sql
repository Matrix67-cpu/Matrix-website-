-- MATRIX member directory, visitor analytics, presence and account controls.
alter table public.profiles
  add column if not exists last_seen_at timestamptz,
  add column if not exists force_logout_at timestamptz,
  add column if not exists is_banned boolean not null default false,
  add column if not exists banned_at timestamptz,
  add column if not exists ban_reason text,
  add column if not exists banned_by uuid;

create index if not exists profiles_last_seen_at_idx on public.profiles(last_seen_at desc);
create index if not exists profiles_role_last_seen_idx on public.profiles(role, last_seen_at desc);

create table if not exists public.matrix_site_visitors (
  visitor_id uuid primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  visit_count bigint not null default 1 check (visit_count > 0)
);
alter table public.matrix_site_visitors enable row level security;
revoke all on table public.matrix_site_visitors from public, anon, authenticated;

create or replace function public.matrix_track_site_visit(p_visitor_id uuid)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  if p_visitor_id is null then raise exception 'Visitor identifier is required'; end if;
  insert into public.matrix_site_visitors(visitor_id, first_seen_at, last_seen_at, visit_count)
  values (p_visitor_id, pg_catalog.now(), pg_catalog.now(), 1)
  on conflict (visitor_id) do update
    set last_seen_at = excluded.last_seen_at,
        visit_count = public.matrix_site_visitors.visit_count + 1;
end;
$function$;
revoke all on function public.matrix_track_site_visit(uuid) from public;
grant execute on function public.matrix_track_site_visit(uuid) to anon, authenticated;

create or replace function public.matrix_member_presence()
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_last_seen timestamptz;
  v_force_logout timestamptz;
  v_is_banned boolean;
  v_banned_at timestamptz;
  v_ban_reason text;
  v_iat bigint;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  update public.profiles set last_seen_at = pg_catalog.now() where id = v_uid
  returning role, last_seen_at, force_logout_at, is_banned, banned_at, ban_reason
  into v_role, v_last_seen, v_force_logout, v_is_banned, v_banned_at, v_ban_reason;
  if not found then
    return pg_catalog.jsonb_build_object('profile_missing', true, 'banned', false, 'force_logout', false);
  end if;
  v_iat := nullif(auth.jwt() ->> 'iat', '')::bigint;
  return pg_catalog.jsonb_build_object(
    'profile_missing', false, 'role', v_role, 'last_seen_at', v_last_seen,
    'banned', coalesce(v_is_banned, false), 'banned_at', v_banned_at, 'ban_reason', v_ban_reason,
    'force_logout', v_force_logout is not null
      and (v_iat is null or v_force_logout > pg_catalog.to_timestamp(v_iat))
  );
end;
$function$;
revoke all on function public.matrix_member_presence() from public, anon;
grant execute on function public.matrix_member_presence() to authenticated;

create or replace function private.is_matrix_admin()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$function$;
