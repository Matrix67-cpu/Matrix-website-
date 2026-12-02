-- Aggregate material engagement without storing student identities or exposing event rows.
begin;
create table if not exists public.matrix_material_metrics (
 material_id uuid primary key references public.materials(id) on delete cascade,
 view_count bigint not null default 0 check (view_count >= 0),
 download_count bigint not null default 0 check (download_count >= 0),
 updated_at timestamptz not null default now()
);
alter table public.matrix_material_metrics enable row level security;
revoke all on table public.matrix_material_metrics from public, anon, authenticated;
grant select, insert, update on table public.matrix_material_metrics to service_role;

create table if not exists public.matrix_material_metric_events (
 material_id uuid not null references public.materials(id) on delete cascade,
 visitor_id uuid not null,
 metric text not null check (metric in ('views','downloads')),
 event_day date not null default current_date,
 primary key(material_id,visitor_id,metric,event_day)
);
alter table public.matrix_material_metric_events enable row level security;
revoke all on table public.matrix_material_metric_events from public, anon, authenticated;
grant select, insert on table public.matrix_material_metric_events to service_role;

create or replace function public.matrix_material_metric_after_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
 insert into public.matrix_material_metrics(material_id,view_count,download_count,updated_at)
 values(new.material_id,case when new.metric='views' then 1 else 0 end,case when new.metric='downloads' then 1 else 0 end,now())
 on conflict(material_id) do update set
  view_count=public.matrix_material_metrics.view_count+excluded.view_count,
  download_count=public.matrix_material_metrics.download_count+excluded.download_count,
  updated_at=now();
 return new;
end;
$$;
revoke all on function public.matrix_material_metric_after_insert() from public, anon, authenticated;
grant execute on function public.matrix_material_metric_after_insert() to service_role;
drop trigger if exists matrix_material_metric_inserted on public.matrix_material_metric_events;
create trigger matrix_material_metric_inserted
after insert on public.matrix_material_metric_events
for each row execute function public.matrix_material_metric_after_insert();
commit;
