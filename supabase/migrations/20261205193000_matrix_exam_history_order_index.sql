-- Match the student's per-user, newest-first exam history query and tie-break order.
create index if not exists exam_attempts_user_history_order_idx
  on public.exam_attempts (user_id, submitted_at desc, id asc);
