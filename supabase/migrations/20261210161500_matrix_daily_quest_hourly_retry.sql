-- Retry daily quest generation each hour until the day's eligible source exams exist.
-- The generator is idempotent for (quest_date, level) and publishes only complete quests.

do $$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id
  from cron.job
  where jobname = 'matrix-daily-quest-generation'
  limit 1;

  if v_job_id is not null then
    perform cron.alter_job(
      v_job_id,
      command := $command$
        select private.matrix_generate_daily_quests((now() at time zone 'Africa/Cairo')::date);
      $command$
    );
  end if;
end;
$$;
