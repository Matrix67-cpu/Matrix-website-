-- Keep last_seen_at unchanged during an active session; stamp it only when the session ends.
create or replace function private.matrix_social_touch_presence(p_online boolean)
returns timestamptz language plpgsql security definer set search_path=''
as $$
declare v_seen timestamptz;
begin
 if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
 v_seen:=case when coalesce(p_online,false) then null else now() end;
 update public.matrix_social_profiles
 set last_seen_at=case when coalesce(p_online,false) then last_seen_at else now() end,
     updated_at=now()
 where user_id=(select auth.uid());
 if not found then raise exception 'MATRIX profile not found'; end if;
 return v_seen;
end;
$$;
