-- Keep last_seen_at fresh during an active session so abrupt disconnects still show a useful last-seen time.
create or replace function private.matrix_social_touch_presence(p_online boolean)
returns timestamptz language plpgsql security definer set search_path=''
as $$
declare v_seen timestamptz:=now();
begin
 if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
 update public.matrix_social_profiles
 set last_seen_at=v_seen,updated_at=now()
 where user_id=(select auth.uid());
 if not found then raise exception 'MATRIX profile not found'; end if;
 return v_seen;
end;
$$;
