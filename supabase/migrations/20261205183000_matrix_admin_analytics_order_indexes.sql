-- Match MATRIX admin analytics top-N queries with deterministic, ordered indexes.
create index if not exists exam_attempts_admin_recent_idx
  on public.exam_attempts (submitted_at desc, id asc);

create index if not exists matrix_material_metrics_views_idx
  on public.matrix_material_metrics (view_count desc, material_id asc);

create index if not exists matrix_site_visitors_last_seen_idx
  on public.matrix_site_visitors (last_seen_at desc, visitor_id asc);
