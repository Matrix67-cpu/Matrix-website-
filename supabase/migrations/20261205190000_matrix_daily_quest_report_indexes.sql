-- Support the date-filtered, newest-first admin report query.
create index if not exists matrix_daily_quest_attempts_started_id_idx
  on public.matrix_daily_quest_attempts (started_at desc, id asc);
