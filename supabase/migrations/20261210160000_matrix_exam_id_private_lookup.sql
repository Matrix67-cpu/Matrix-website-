-- Move exam ID source records out of public static assets.
-- Data is imported once into the private table by the controlled migration
-- workflow; student-facing reads go through matrix-exam-id-lookup only.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists private.matrix_exam_id_records (
  id bigint generated always as identity primary key,
  full_name text not null,
  normalized_name text not null,
  seat text not null,
  committee text,
  serial text,
  room text,
  branch text not null
);

alter table private.matrix_exam_id_records enable row level security;
revoke all on table private.matrix_exam_id_records from public, anon, authenticated;
grant select, insert, update, delete on table private.matrix_exam_id_records to service_role;

create index if not exists matrix_exam_id_normalized_name_idx
  on private.matrix_exam_id_records (normalized_name);
create index if not exists matrix_exam_id_seat_idx
  on private.matrix_exam_id_records (seat);

create or replace function public.matrix_exam_id_search(search_tokens text[])
returns table (
  full_name text,
  seat text,
  committee text,
  serial text,
  room text,
  branch text
)
language sql
security definer
set search_path = pg_catalog, private
as $function$
  select r.full_name, r.seat, r.committee, r.serial, r.room, r.branch
  from private.matrix_exam_id_records r
  where cardinality(search_tokens) between 1 and 6
    and not exists (
      select 1 from unnest(search_tokens) as token
      where token = '' or position(token in r.normalized_name) = 0
    )
  order by r.full_name asc
  limit 25;
$function$;

revoke all on function public.matrix_exam_id_search(text[]) from public, anon, authenticated;
grant execute on function public.matrix_exam_id_search(text[]) to service_role;

commit;
