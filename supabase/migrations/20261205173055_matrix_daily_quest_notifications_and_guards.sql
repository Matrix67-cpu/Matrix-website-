alter table public.matrix_daily_quest_attempts
  alter column answers set default '{}'::jsonb;

do $constraints$
begin
  if not exists (
    select 1 from pg_constraint
    where conname='matrix_daily_quest_attempts_answers_object'
      and conrelid='public.matrix_daily_quest_attempts'::regclass
  ) then
    alter table public.matrix_daily_quest_attempts
      add constraint matrix_daily_quest_attempts_answers_object
      check (jsonb_typeof(answers)='object');
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname='matrix_daily_quest_questions_answer_in_options'
      and conrelid='public.matrix_daily_quest_questions'::regclass
  ) then
    alter table public.matrix_daily_quest_questions
      add constraint matrix_daily_quest_questions_answer_in_options
      check (answer_index < jsonb_array_length(options));
  end if;
end
$constraints$;

create unique index if not exists matrix_daily_quest_notifications_user_quest_type_uidx
  on public.matrix_daily_quest_notifications(user_id,quest_id,notification_type)
  where quest_id is not null;

create or replace function private.matrix_notify_students_of_daily_quest()
returns trigger
language plpgsql
security definer
set search_path to 'public','private','pg_temp'
as $function$
begin
  if new.status='published' then
    insert into public.matrix_daily_quest_notifications(
      user_id,quest_id,notification_type,title,body,payload
    )
    select p.id,new.id,'daily_quest','مهمة يومية جديدة',
      'تحدي اليوم — رتبة '||new.level||' جاهز. لديك محاولة واحدة.',
      jsonb_build_object('level',new.level,'quest_date',new.quest_date)
    from public.profiles p
    where p.role='student'
    on conflict (user_id,quest_id,notification_type) where quest_id is not null do nothing;
  end if;
  return new;
end;
$function$;

drop trigger if exists matrix_daily_quest_notify_students on public.matrix_daily_quests;
create trigger matrix_daily_quest_notify_students
after insert on public.matrix_daily_quests
for each row execute function private.matrix_notify_students_of_daily_quest();

insert into public.matrix_daily_quest_notifications(
  user_id,quest_id,notification_type,title,body,payload
)
select p.id,q.id,'daily_quest','مهمة يومية جديدة',
  'تحدي اليوم — رتبة '||q.level||' جاهز. لديك محاولة واحدة.',
  jsonb_build_object('level',q.level,'quest_date',q.quest_date)
from public.profiles p
cross join public.matrix_daily_quests q
where p.role='student' and q.status='published' and q.expires_at>now()
on conflict (user_id,quest_id,notification_type) where quest_id is not null do nothing;
