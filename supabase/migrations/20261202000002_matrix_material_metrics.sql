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

create or replace function public.matrix_increment_material_metric(p_material_id uuid, p_metric text, p_visitor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
 inserted_count integer;
begin
 if p_metric not in ('views','downloads') then
  raise exception 'Unsupported material metric';
 end if;
 if not exists(select 1 from public.materials where id = p_material_id) then
  raise exception 'Material not found';
 end if;
 insert into public.matrix_material_metric_events(material_id,visitor_id,metric,event_day)
 values(p_material_id,p_visitor_id,p_metric,current_date) on conflict do nothing;
 get diagnostics inserted_count = row_count;
 if inserted_count > 0 then
  insert into public.matrix_material_metrics(material_id,view_count,download_count,updated_at)
  values(p_material_id,case when p_metric='views' then 1 else 0 end,case when p_metric='downloads' then 1 else 0 end,now())
  on conflict(material_id) do update set
   view_count=public.matrix_material_metrics.view_count+excluded.view_count,
   download_count=public.matrix_material_metrics.download_count+excluded.download_count,
   updated_at=now();
 end if;
end;
$$;
revoke all on function public.matrix_increment_material_metric(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.matrix_increment_material_metric(uuid,text,uuid) to service_role;
commit;
