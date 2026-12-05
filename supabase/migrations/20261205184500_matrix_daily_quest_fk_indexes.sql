-- Cover the remaining foreign keys identified by the Supabase performance advisor.
-- Existing composite/unique indexes already cover the other daily-quest foreign keys.

create index if not exists matrix_daily_quest_notifications_quest_id_idx
  on public.matrix_daily_quest_notifications (quest_id);

create index if not exists matrix_daily_quest_questions_source_exam_id_idx
  on public.matrix_daily_quest_questions (source_exam_id);

create index if not exists matrix_daily_quests_created_by_idx
  on public.matrix_daily_quests (created_by);

create index if not exists matrix_quest_point_ledger_quest_id_idx
  on public.matrix_quest_point_ledger (quest_id);

create index if not exists matrix_quest_point_ledger_user_id_idx
  on public.matrix_quest_point_ledger (user_id);
