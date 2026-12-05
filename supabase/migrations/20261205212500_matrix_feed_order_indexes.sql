-- Stable ordering indexes for high-traffic student and support feeds.
create index if not exists matrix_exam_post_comments_exam_created_id_idx
  on public.matrix_exam_post_comments (exam_id, created_at asc, id asc);

create index if not exists matrix_support_messages_thread_created_id_idx
  on public.matrix_support_messages (thread_id, created_at asc, id asc);

create index if not exists matrix_support_threads_deleted_updated_id_idx
  on public.matrix_support_threads (deleted_at, updated_at desc, id asc);

create index if not exists matrix_student_favorites_user_created_id_idx
  on public.matrix_student_favorites (user_id, created_at desc, material_id asc);
