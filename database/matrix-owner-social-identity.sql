-- Reserve the public MATRIX identity for the primary owner account only.
update public.matrix_social_profiles
set username='MATRIX', username_key='matrix', display_mode='username', updated_at=now()
where user_id='6174e3fa-1772-4942-8118-bdf87df28e65'::uuid;
