-- Keep exact unread notification counts efficient for each signed-in user.
create index if not exists matrix_daily_quest_notifications_unread_user_idx
  on public.matrix_daily_quest_notifications (user_id)
  where read_at is null;
