create table if not exists public.matrix_daily_quest_settings (
  id boolean primary key default true check (id is true),
  timezone text not null default 'Africa/Cairo',
  questions_per_exam jsonb not null default '{"B":2,"A":5,"S":10}'::jsonb,
  seconds_per_question integer not null default 30 check (seconds_per_question between 10 and 180),
  points_perfect jsonb not null default '{"B":10,"A":25,"S":50}'::jsonb,
  xp_perfect jsonb not null default '{"B":20,"A":50,"S":100}'::jsonb,
  explanations_after_submit boolean not null default true,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.matrix_daily_quest_settings(id) values(true)
on conflict(id) do nothing;

create table if not exists public.matrix_daily_quests (
  id uuid primary key default gen_random_uuid(),
  quest_date date not null,
  level text not null check (level in ('B','A','S')),
  title text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  question_count integer not null default 0 check (question_count >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  points_perfect integer not null default 0 check (points_perfect >= 0),
  xp_perfect integer not null default 0 check (xp_perfect >= 0),
  source_summary jsonb not null default '[]'::jsonb,
  generation_mode text not null default 'curated_bank',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  expires_at timestamptz not null,
  unique(quest_date, level)
);

create table if not exists public.matrix_daily_quest_questions (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.matrix_daily_quests(id) on delete cascade,
  question_order integer not null check (question_order > 0),
  source_exam_id uuid not null references public.exams(id) on delete restrict,
  source_exam_title text not null,
  subject text not null,
  source_question_index integer not null check (source_question_index >= 0),
  question_text text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array'),
  answer_index integer not null check (answer_index >= 0),
  explanation text,
  explanation_enabled boolean not null default false,
  chapter text,
  topic text,
  source_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(quest_id, question_order),
  unique(quest_id, source_exam_id, source_question_index)
);

create table if not exists public.matrix_daily_quest_attempts (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.matrix_daily_quests(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete cascade,
  display_mode text not null check (display_mode in ('one_by_one','all_at_once')),
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired','abandoned')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  answers jsonb not null default '[]'::jsonb,
  correct_count integer,
  total_questions integer not null check (total_questions > 0),
  percentage numeric(5,2),
  points_awarded integer not null default 0,
  xp_awarded integer not null default 0,
  current_question_index integer not null default 0,
  current_question_started_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(quest_id, user_id)
);

create table if not exists public.matrix_quest_handles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  handle text not null,
  created_at timestamptz not null default now(),
  constraint matrix_quest_handle_length check (char_length(handle) between 3 and 24),
  constraint matrix_quest_handle_format check (handle ~ '^[[:alnum:]_]+$')
);
create unique index if not exists matrix_quest_handles_handle_key_idx
  on public.matrix_quest_handles (lower(handle));

create table if not exists public.matrix_quest_progress (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  total_xp bigint not null default 0 check (total_xp >= 0),
  total_points bigint not null default 0 check (total_points >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  last_completed_date date,
  rank text not null default 'E' check (rank in ('E','D','C','B','A','S')),
  updated_at timestamptz not null default now()
);

create table if not exists public.matrix_quest_point_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  quest_id uuid not null references public.matrix_daily_quests(id) on delete restrict,
  attempt_id uuid not null unique references public.matrix_daily_quest_attempts(id) on delete restrict,
  season_key text not null,
  points integer not null check (points >= 0),
  xp integer not null check (xp >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.matrix_daily_quest_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  quest_id uuid references public.matrix_daily_quests(id) on delete set null,
  notification_type text not null,
  title text not null,
  body text not null default '',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists matrix_daily_quests_status_expiry_idx
  on public.matrix_daily_quests(status, expires_at);
create index if not exists matrix_daily_quest_questions_quest_order_idx
  on public.matrix_daily_quest_questions(quest_id, question_order);
create index if not exists matrix_daily_quest_attempts_user_created_idx
  on public.matrix_daily_quest_attempts(user_id, created_at desc);
create index if not exists matrix_daily_quest_attempts_quest_status_idx
  on public.matrix_daily_quest_attempts(quest_id, status);
create index if not exists matrix_quest_ledger_season_points_idx
  on public.matrix_quest_point_ledger(season_key, points desc);
create index if not exists matrix_quest_notifications_user_created_idx
  on public.matrix_daily_quest_notifications(user_id, created_at desc);

alter table public.matrix_daily_quest_settings enable row level security;
alter table public.matrix_daily_quests enable row level security;
alter table public.matrix_daily_quest_questions enable row level security;
alter table public.matrix_daily_quest_attempts enable row level security;
alter table public.matrix_quest_handles enable row level security;
alter table public.matrix_quest_progress enable row level security;
alter table public.matrix_quest_point_ledger enable row level security;
alter table public.matrix_daily_quest_notifications enable row level security;

drop policy if exists matrix_daily_quests_read_published on public.matrix_daily_quests;
create policy matrix_daily_quests_read_published
  on public.matrix_daily_quests for select to authenticated
  using (status='published' and expires_at > now());

drop policy if exists matrix_daily_quest_attempts_read_own on public.matrix_daily_quest_attempts;
create policy matrix_daily_quest_attempts_read_own
  on public.matrix_daily_quest_attempts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists matrix_quest_handles_read_own on public.matrix_quest_handles;
create policy matrix_quest_handles_read_own
  on public.matrix_quest_handles for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists matrix_quest_progress_read_own on public.matrix_quest_progress;
create policy matrix_quest_progress_read_own
  on public.matrix_quest_progress for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists matrix_daily_quest_notifications_read_own on public.matrix_daily_quest_notifications;
create policy matrix_daily_quest_notifications_read_own
  on public.matrix_daily_quest_notifications for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.matrix_daily_quest_settings, public.matrix_daily_quests,
  public.matrix_daily_quest_questions, public.matrix_daily_quest_attempts,
  public.matrix_quest_handles, public.matrix_quest_progress,
  public.matrix_quest_point_ledger, public.matrix_daily_quest_notifications
from public, anon, authenticated;

grant select on public.matrix_daily_quests, public.matrix_daily_quest_attempts,
  public.matrix_quest_handles, public.matrix_quest_progress,
  public.matrix_daily_quest_notifications to authenticated;

grant all on public.matrix_daily_quest_settings, public.matrix_daily_quests,
  public.matrix_daily_quest_questions, public.matrix_daily_quest_attempts,
  public.matrix_quest_handles, public.matrix_quest_progress,
  public.matrix_quest_point_ledger, public.matrix_daily_quest_notifications
to service_role;

create or replace function private.matrix_generate_daily_quests(
  p_date date default ((now() at time zone 'Africa/Cairo')::date)
)
returns integer
language plpgsql
security definer
set search_path to 'public', 'private', 'pg_temp'
as $function$
declare
  v_settings public.matrix_daily_quest_settings%rowtype;
  v_level text;
  v_per_exam integer;
  v_total integer;
  v_summary jsonb;
  v_quest_id uuid;
  v_inserted integer;
  v_created integer := 0;
  v_points integer;
  v_xp integer;
begin
  select * into v_settings from public.matrix_daily_quest_settings where id=true;
  if not found or not v_settings.enabled then return 0; end if;

  for v_level in select unnest(array['B','A','S']) loop
    v_per_exam := coalesce((v_settings.questions_per_exam->>v_level)::integer,0);
    if v_per_exam < 1 or v_per_exam > 30 then continue; end if;
    v_points := coalesce((v_settings.points_perfect->>v_level)::integer,0);
    v_xp := coalesce((v_settings.xp_perfect->>v_level)::integer,0);

    with valid_questions as (
      select
        e.id as source_exam_id,
        e.title as source_exam_title,
        e.subject,
        (q.ordinality - 1)::integer as source_question_index,
        q.item as question_data,
        case when coalesce(q.item->>'answerIndex','') ~ '^[0-9]+$'
          then (q.item->>'answerIndex')::integer else null end as answer_index,
        case when jsonb_typeof(q.item->'options')='array'
          then jsonb_array_length(q.item->'options') else 0 end as option_count
      from public.exams e
      cross join lateral jsonb_array_elements(e.questions) with ordinality as q(item, ordinality)
      where e.published=true and e.exam_type='json'
        and coalesce(btrim(q.item->>'question'),'') <> ''
        and jsonb_typeof(q.item->'options')='array'
    ),
    ranked as (
      select *, row_number() over (
        partition by source_exam_id
        order by md5(coalesce(question_data->>'question','') || p_date::text || v_level)
      ) as rn
      from valid_questions
      where answer_index is not null and answer_index >= 0 and answer_index < option_count and option_count >= 2
    ),
    chosen as (
      select * from ranked where rn <= v_per_exam
    )
    select coalesce(sum(source_count),0),
      coalesce(jsonb_agg(jsonb_build_object(
        'exam_id',source_exam_id,
        'exam_title',source_exam_title,
        'subject',subject,
        'question_count',source_count
      ) order by subject,source_exam_title),'[]'::jsonb)
    into v_total,v_summary
    from (
      select source_exam_id,source_exam_title,subject,count(*)::integer as source_count
      from chosen
      group by source_exam_id,source_exam_title,subject
    ) summary;

    if v_total < v_per_exam then continue; end if;

    insert into public.matrix_daily_quests(
      quest_date,level,title,description,status,question_count,duration_seconds,
      points_perfect,xp_perfect,source_summary,generation_mode,published_at,expires_at
    )
    values(
      p_date,v_level,'تحدي اليوم — رتبة '||v_level,
      'تحدٍ يومي من أسئلة الامتحانات المنشورة في المواد الدراسية.',
      'published',v_total,v_total*v_settings.seconds_per_question,
      v_points,v_xp,v_summary,'curated_bank',now(),
      ((p_date+1)::timestamp at time zone 'Africa/Cairo')
    )
    on conflict(quest_date,level) do nothing
    returning id into v_quest_id;

    if v_quest_id is null then continue; end if;

    with valid_questions as (
      select
        e.id as source_exam_id,
        e.title as source_exam_title,
        e.subject,
        e.show_explanations,
        (q.ordinality - 1)::integer as source_question_index,
        q.item as question_data,
        case when coalesce(q.item->>'answerIndex','') ~ '^[0-9]+$'
          then (q.item->>'answerIndex')::integer else null end as answer_index,
        case when jsonb_typeof(q.item->'options')='array'
          then jsonb_array_length(q.item->'options') else 0 end as option_count
      from public.exams e
      cross join lateral jsonb_array_elements(e.questions) with ordinality as q(item, ordinality)
      where e.published=true and e.exam_type='json'
        and coalesce(btrim(q.item->>'question'),'') <> ''
        and jsonb_typeof(q.item->'options')='array'
    ),
    ranked as (
      select *, row_number() over (
        partition by source_exam_id
        order by md5(coalesce(question_data->>'question','') || p_date::text || v_level)
      ) as rn
      from valid_questions
      where answer_index is not null and answer_index >= 0 and answer_index < option_count and option_count >= 2
    ),
    chosen as (
      select * from ranked where rn <= v_per_exam
    ),
    ordered as (
      select *, row_number() over(order by subject,source_exam_title,source_question_index)::integer as question_order
      from chosen
    )
    insert into public.matrix_daily_quest_questions(
      quest_id,question_order,source_exam_id,source_exam_title,subject,source_question_index,
      question_text,options,answer_index,explanation,explanation_enabled,chapter,topic,source_payload
    )
    select
      v_quest_id,question_order,source_exam_id,source_exam_title,subject,source_question_index,
      question_data->>'question',question_data->'options',answer_index,
      case when show_explanations and v_settings.explanations_after_submit
        then coalesce(question_data->>'explanation',question_data->>'rationale') else null end,
      (show_explanations and v_settings.explanations_after_submit),
      coalesce(question_data->>'chapter',question_data->>'chapterTitle'),
      question_data->>'topic',
      question_data
    from ordered
    order by question_order;

    get diagnostics v_inserted = row_count;
    if v_inserted <> v_total then
      delete from public.matrix_daily_quests where id=v_quest_id;
      continue;
    end if;

    v_created := v_created + 1;
  end loop;

  return v_created;
end;
$function$;

create or replace function public.matrix_admin_generate_daily_quests(
  p_date date,
  p_actor_id uuid
)
returns integer
language plpgsql
security definer
set search_path to 'public', 'private', 'pg_temp'
as $function$
begin
  if p_actor_id is null or not exists (
    select 1 from public.profiles where id=p_actor_id and role='admin'
  ) then
    raise exception 'Only MATRIX administrators can generate daily quests';
  end if;
  return private.matrix_generate_daily_quests(coalesce(p_date,(now() at time zone 'Africa/Cairo')::date));
end;
$function$;

revoke all on function private.matrix_generate_daily_quests(date) from public, anon, authenticated;
grant execute on function private.matrix_generate_daily_quests(date) to service_role;
revoke all on function public.matrix_admin_generate_daily_quests(date,uuid) from public, anon, authenticated;
grant execute on function public.matrix_admin_generate_daily_quests(date,uuid) to service_role;

create extension if not exists pg_cron;

do $schedule$
declare
  v_job_id bigint;
begin
  for v_job_id in select jobid from cron.job where jobname='matrix-daily-quest-generation' loop
    perform cron.unschedule(v_job_id);
  end loop;
  perform cron.schedule(
    'matrix-daily-quest-generation',
    '0 * * * *',
    $$select private.matrix_generate_daily_quests((now() at time zone 'Africa/Cairo')::date)
      where extract(hour from now() at time zone 'Africa/Cairo') = 0;$$
  );
end
$schedule$;
