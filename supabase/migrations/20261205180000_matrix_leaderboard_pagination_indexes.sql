-- Support the ordered pagination used by the MATRIX exam and daily-quest leaderboards.
-- These indexes are deliberately non-unique and do not modify existing records.

create index if not exists exam_attempts_full_leaderboard_order_idx
  on public.exam_attempts (submitted_at desc, id asc)
  where attempt_type = 'full';

create index if not exists matrix_quest_point_ledger_created_id_idx
  on public.matrix_quest_point_ledger (created_at desc, id asc);
