-- MATRIX: exam attempt sessions, AI feedback, owner-reviewed learning posts, and measured chat moderation.
-- Applied to zlsmtkesrwwibhgmmmta on 2026-12-02.

begin;

create table if not exists public.exam_attempt_sessions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_type text not null default 'full'
    check (attempt_type in ('full','wrong_retry')),
  source_attempt_id uuid references public.exam_attempts(id) on delete set null,
  question_indices jsonb not null default '[]'::jsonb
    check (jsonb_typeof(question_indices) = 'array'),
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'active'
    check (status in ('active','submitted','expired','cancelled')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint exam_attempt_sessions_expiry_after_start
    check (expires_at is null or expires_at > started_at)
);

create index if not exists exam_attempt_sessions_owner_idx
  on public.exam_attempt_sessions(user_id, exam_id, created_at desc);

create unique index if not exists exam_attempt_sessions_one_active_per_mode
  on public.exam_attempt_sessions(exam_id, user_id, attempt_type)
  where status = 'active';

alter table public.exam_attempt_sessions enable row level security;
revoke all on table public.exam_attempt_sessions from public, anon, authenticated;
grant all on table public.exam_attempt_sessions to service_role;

alter table public.exam_attempts
  add column if not exists ai_feedback jsonb;

create table if not exists public.matrix_material_post_drafts (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.matrix_exam_sources(id) on delete cascade,
  title text not null,
  subject text not null,
  category text not null default 'summaries'
    check (category = any (array['summaries'::text,'solutions'::text,'library'::text,'exams'::text])),
  description text not null default '',
  post_text text not null default '',
  key_points jsonb not null default '[]'::jsonb
    check (jsonb_typeof(key_points) = 'array'),
  status text not null default 'draft'
    check (status in ('draft','published','rejected')),
  published_material_id uuid references public.materials(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists matrix_material_post_drafts_status_idx
  on public.matrix_material_post_drafts(status, updated_at desc);
create index if not exists matrix_material_post_drafts_source_idx
  on public.matrix_material_post_drafts(source_id, created_at desc);

alter table public.matrix_material_post_drafts enable row level security;
revoke all on table public.matrix_material_post_drafts from public, anon, authenticated;
grant all on table public.matrix_material_post_drafts to service_role;

create index if not exists matrix_chat_violations_user_category_created_idx
  on public.matrix_chat_violations(user_id, category, created_at desc);

create or replace function private.enforce_matrix_chat_spam_ban()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent_violation_count integer;
  strike_window interval;
  restriction_reason text;
begin
  if new.user_id is distinct from (select auth.uid()) then
    return new;
  end if;

  if new.category = 'spam' then
    strike_window := interval '10 minutes';
    restriction_reason := 'إيقاف تلقائي لمدة ساعة بسبب تكرار الرسائل المزعجة';
  elsif new.category = 'abusive' then
    strike_window := interval '24 hours';
    restriction_reason := 'إيقاف مؤقت لمدة ساعة بسبب تكرار الإساءة الموجهة';
  else
    return new;
  end if;

  select count(*) into recent_violation_count
  from public.matrix_chat_violations v
  where v.user_id = new.user_id
    and v.category = new.category
    and v.created_at >= pg_catalog.now() - strike_window;

  if recent_violation_count >= 3 then
    insert into public.matrix_chat_restrictions
      (user_id,banned_until,reason,updated_by,updated_at)
    values
      (new.user_id,pg_catalog.now() + interval '1 hour',
       restriction_reason,null,pg_catalog.now())
    on conflict (user_id) do update
      set banned_until=excluded.banned_until,
          reason=excluded.reason,
          updated_by=null,
          updated_at=excluded.updated_at;
  end if;

  return new;
end;
$$;

drop trigger if exists matrix_chat_spam_ban_after_violation
  on public.matrix_chat_violations;
create trigger matrix_chat_spam_ban_after_violation
  after insert on public.matrix_chat_violations
  for each row execute function private.enforce_matrix_chat_spam_ban();

commit;
