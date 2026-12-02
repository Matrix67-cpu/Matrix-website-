-- MATRIX: temporary member suspensions with automatic expiry at presence checks.
-- Applied to zlsmtkesrwwibhgmmmta on 2026-12-02.

begin;

alter table public.profiles
  add column if not exists ban_expires_at timestamptz;

create index if not exists profiles_ban_expires_at_idx
  on public.profiles(ban_expires_at)
  where is_banned = true and ban_expires_at is not null;

create or replace function public.matrix_member_presence()
returns jsonb
language plpgsql
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_last_seen timestamptz;
  v_force_logout timestamptz;
  v_is_banned boolean;
  v_banned_at timestamptz;
  v_ban_reason text;
  v_ban_expires_at timestamptz;
  v_iat bigint;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
    set last_seen_at = pg_catalog.now()
    where id = v_uid
    returning role,last_seen_at,force_logout_at,is_banned,banned_at,ban_reason,ban_expires_at
    into v_role,v_last_seen,v_force_logout,v_is_banned,v_banned_at,v_ban_reason,v_ban_expires_at;

  if not found then
    return pg_catalog.jsonb_build_object('profile_missing',true,'banned',false,'force_logout',false);
  end if;

  v_iat := nullif(auth.jwt() ->> 'iat', '')::bigint;

  return pg_catalog.jsonb_build_object(
    'profile_missing',false,
    'role',v_role,
    'last_seen_at',v_last_seen,
    'banned',coalesce(v_is_banned,false)
      and (v_ban_expires_at is null or v_ban_expires_at > pg_catalog.now()),
    'banned_at',v_banned_at,
    'ban_reason',case when v_ban_expires_at is not null and v_ban_expires_at <= pg_catalog.now() then null else v_ban_reason end,
    'ban_expires_at',v_ban_expires_at,
    'force_logout',v_force_logout is not null
      and (v_iat is null or v_force_logout > pg_catalog.to_timestamp(v_iat))
  );
end;
$function$;

commit;
