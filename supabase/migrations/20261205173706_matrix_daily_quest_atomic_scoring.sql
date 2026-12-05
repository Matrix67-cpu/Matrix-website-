create or replace function public.matrix_finalize_daily_quest_attempt(
  p_attempt_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path to 'public','private','pg_temp'
as $function$
declare
  v_attempt public.matrix_daily_quest_attempts%rowtype;
  v_quest public.matrix_daily_quests%rowtype;
  v_question record;
  v_total integer;
  v_correct integer := 0;
  v_selected text;
  v_status text;
  v_percentage numeric(5,2);
  v_points integer;
  v_xp integer;
  v_today date;
  v_yesterday date;
  v_current_streak integer;
  v_best_streak integer;
  v_total_xp bigint;
  v_total_points bigint;
  v_rank text;
  v_progress public.matrix_quest_progress%rowtype;
  v_ledger_id uuid;
begin
  if p_actor_id is null or not exists (
    select 1 from public.profiles where id=p_actor_id and role='student'
  ) then
    raise exception 'Only active MATRIX students can submit daily quests';
  end if;

  select * into v_attempt
  from public.matrix_daily_quest_attempts
  where id=p_attempt_id and user_id=p_actor_id
  for update;

  if not found then raise exception 'Quest attempt not found'; end if;

  if v_attempt.submitted_at is not null or v_attempt.status in ('submitted','expired') then
    return jsonb_build_object(
      'status',v_attempt.status,'correct_count',v_attempt.correct_count,
      'total_questions',v_attempt.total_questions,'percentage',v_attempt.percentage,
      'points_awarded',v_attempt.points_awarded,'xp_awarded',v_attempt.xp_awarded
    );
  end if;

  select * into v_quest from public.matrix_daily_quests where id=v_attempt.quest_id;
  if not found then raise exception 'Quest not found'; end if;

  select count(*)::integer into v_total
  from public.matrix_daily_quest_questions where quest_id=v_attempt.quest_id;
  if v_total < 1 or v_total <> v_attempt.total_questions then
    raise exception 'Quest question snapshot is incomplete';
  end if;

  for v_question in
    select question_order,answer_index
    from public.matrix_daily_quest_questions
    where quest_id=v_attempt.quest_id
    order by question_order
  loop
    v_selected := v_attempt.answers->>((v_question.question_order-1)::text);
    if v_selected is not null and v_selected <> 'null' then
      begin
        if v_selected::integer = v_question.answer_index then
          v_correct := v_correct + 1;
        end if;
      exception when invalid_text_representation then
        null;
      end;
    end if;
  end loop;

  v_percentage := round((v_correct::numeric / v_total::numeric) * 100,2);
  v_points := floor(v_quest.points_perfect::numeric * v_correct::numeric / v_total::numeric)::integer;
  v_xp := floor(v_quest.xp_perfect::numeric * v_correct::numeric / v_total::numeric)::integer;
  v_status := case when now() > v_attempt.expires_at then 'expired' else 'submitted' end;

  update public.matrix_daily_quest_attempts
  set status=v_status,submitted_at=now(),correct_count=v_correct,total_questions=v_total,
      percentage=v_percentage,points_awarded=v_points,xp_awarded=v_xp,last_activity_at=now()
  where id=v_attempt.id and user_id=p_actor_id;

  v_ledger_id := null;
  insert into public.matrix_quest_point_ledger(user_id,quest_id,attempt_id,season_key,points,xp)
  values(p_actor_id,v_quest.id,v_attempt.id,to_char((now() at time zone 'Africa/Cairo')::date,'YYYY-MM'),v_points,v_xp)
  on conflict(attempt_id) do nothing
  returning id into v_ledger_id;

  if v_ledger_id is not null then
    v_today := (now() at time zone 'Africa/Cairo')::date;
    v_yesterday := v_today - 1;
    select * into v_progress from public.matrix_quest_progress where user_id=p_actor_id for update;

    if not found then
      v_current_streak := 1;
      v_best_streak := 1;
      v_total_xp := v_xp;
      v_total_points := v_points;
    else
      v_current_streak := case
        when v_progress.last_completed_date=v_today then v_progress.current_streak
        when v_progress.last_completed_date=v_yesterday then v_progress.current_streak+1
        else 1
      end;
      v_best_streak := greatest(v_progress.best_streak,v_current_streak);
      v_total_xp := v_progress.total_xp + v_xp;
      v_total_points := v_progress.total_points + v_points;
    end if;

    v_rank := case
      when v_total_xp >= 1500 then 'S'
      when v_total_xp >= 1000 then 'A'
      when v_total_xp >= 600 then 'B'
      when v_total_xp >= 300 then 'C'
      when v_total_xp >= 100 then 'D'
      else 'E'
    end;

    insert into public.matrix_quest_progress(
      user_id,total_xp,total_points,current_streak,best_streak,last_completed_date,rank,updated_at
    )
    values(p_actor_id,v_total_xp,v_total_points,v_current_streak,v_best_streak,v_today,v_rank,now())
    on conflict(user_id) do update set
      total_xp=excluded.total_xp,total_points=excluded.total_points,
      current_streak=excluded.current_streak,best_streak=excluded.best_streak,
      last_completed_date=excluded.last_completed_date,rank=excluded.rank,updated_at=excluded.updated_at;
  end if;

  return jsonb_build_object(
    'status',v_status,'correct_count',v_correct,'total_questions',v_total,
    'percentage',v_percentage,'points_awarded',v_points,'xp_awarded',v_xp
  );
end;
$function$;

revoke all on function public.matrix_finalize_daily_quest_attempt(uuid,uuid) from public,anon,authenticated;
grant execute on function public.matrix_finalize_daily_quest_attempt(uuid,uuid) to service_role;
