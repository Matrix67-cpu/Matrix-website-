CREATE OR REPLACE FUNCTION private.matrix_generate_daily_quests(p_date date DEFAULT ((now() AT TIME ZONE 'Africa/Cairo'::text))::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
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
      'draft',v_total,v_total*v_settings.seconds_per_question,
      v_points,v_xp,v_summary,'curated_bank',null,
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

    update public.matrix_daily_quests set status='published',published_at=now() where id=v_quest_id and status='draft';

    v_created := v_created + 1;
  end loop;

  return v_created;
end;
$function$

drop trigger if exists matrix_daily_quest_notify_students on public.matrix_daily_quests;
create trigger matrix_daily_quest_notify_students
after update of status on public.matrix_daily_quests
for each row
when (old.status is distinct from new.status and new.status='published')
execute function private.matrix_notify_students_of_daily_quest();
