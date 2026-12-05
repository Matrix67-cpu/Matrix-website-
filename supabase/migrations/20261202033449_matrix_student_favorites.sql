create table if not exists public.matrix_student_favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  material_id uuid not null references public.materials(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint matrix_student_favorites_pkey primary key (user_id, material_id)
);

create index if not exists matrix_student_favorites_material_id_idx
  on public.matrix_student_favorites (material_id);

alter table public.matrix_student_favorites enable row level security;

revoke all on table public.matrix_student_favorites from anon, authenticated;
grant select, insert, delete on table public.matrix_student_favorites to authenticated;

drop policy if exists "Students can read their own favorites" on public.matrix_student_favorites;
create policy "Students can read their own favorites"
  on public.matrix_student_favorites
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can save their own favorites" on public.matrix_student_favorites;
create policy "Students can save their own favorites"
  on public.matrix_student_favorites
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can remove their own favorites" on public.matrix_student_favorites;
create policy "Students can remove their own favorites"
  on public.matrix_student_favorites
  for delete to authenticated
  using ((select auth.uid()) = user_id);
