create or replace function public.matrix_social_revoke_moderator(p_user_id uuid)
returns boolean
language plpgsql security definer set search_path=''
as $$
begin
 if (select auth.uid()) <> '6174e3fa-1772-4942-8118-bdf87df28e65'::uuid
    or not exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin') then return false; end if;
 delete from public.matrix_social_moderators where user_id=p_user_id;
 return found;
end;
$$;
revoke all on function public.matrix_social_revoke_moderator(uuid) from public,anon;
grant execute on function public.matrix_social_revoke_moderator(uuid) to authenticated;

create or replace function public.matrix_social_clear_restriction(p_user_id uuid,p_action text default 'all')
returns boolean
language plpgsql security definer set search_path=''
as $$
begin
 if not (select private.is_matrix_social_moderator()) or p_user_id is null
    or p_action not in ('ban','mute','all') then return false; end if;
 update public.matrix_social_restrictions
 set banned_until=case when p_action in ('ban','all') then null else banned_until end,
     muted_until=case when p_action in ('mute','all') then null else muted_until end,
     reason='Restriction cleared by Social Moderator',
     updated_by=(select auth.uid()),updated_at=now()
 where user_id=p_user_id;
 return found;
end;
$$;
revoke all on function public.matrix_social_clear_restriction(uuid,text) from public,anon;
grant execute on function public.matrix_social_clear_restriction(uuid,text) to authenticated;
