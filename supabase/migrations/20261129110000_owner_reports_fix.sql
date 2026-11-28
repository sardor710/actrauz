-- Weekly owner report, fixes after review (Milestone 9).
--
-- 1. owner_report_finish answers whether it moved a 'sending' row, so the
--    edge function can tell a recorded send from one it must confirm again
--    (at most one report per owner per week).
-- 2. The report and the claim accept only a Monday as the week start.
-- 3. The Monday job runs until 20:00 UTC, so its last run comes at least
--    30 minutes after any claim abandoned by an earlier run turns stale.

-- ---------------------------------------------------------------------------
-- Finish returns boolean
-- ---------------------------------------------------------------------------

-- A return type cannot be changed in place: drop the wrapper and the function
-- and create both again (with the grants below).
drop function public.owner_report_finish_service(uuid, date, text, text);
drop function app.owner_report_finish(uuid, date, text, text);

-- Records how a claimed report ended: 'sent' or 'failed' (with an optional
-- detail, cut to 1000 characters). Only a row still 'sending' moves, so a
-- late run never rewrites a finished week. True when a row moved.
create function app.owner_report_finish(p_owner uuid, p_week_start date, p_status text, p_detail text) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_moved boolean;
begin
  if p_owner is null or p_week_start is null or p_status is null or p_status not in ('sent', 'failed') then
    raise exception 'invalid_argument';
  end if;
  update app.owner_report_log l
  set status = p_status, detail = left(p_detail, 1000), updated_at = now()
  where l.owner_id = p_owner and l.week_start = p_week_start and l.status = 'sending'
  returning true into v_moved;
  return coalesce(v_moved, false);
end $$;

create function public.owner_report_finish_service(p_owner uuid, p_week_start date, p_status text, p_detail text)
returns boolean
language sql security definer
set search_path = ''
as $$ select app.owner_report_finish(p_owner, p_week_start, p_status, p_detail) $$;

revoke all on function app.owner_report_finish(uuid, date, text, text) from public, anon, authenticated;
revoke all on function public.owner_report_finish_service(uuid, date, text, text) from public, anon, authenticated;
grant execute on function public.owner_report_finish_service(uuid, date, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- Monday only
-- ---------------------------------------------------------------------------

-- As in 20261129100000_owner_reports.sql, plus: p_week_start must be a Monday.
create or replace function app.owner_weekly_report(p_week_start date) returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if p_week_start is null then raise exception 'invalid_argument'; end if;
  if extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start must be a Monday' using errcode = 'invalid_parameter_value';
  end if;

  with owners as (
    -- Who is due, decided before any dashboard is read.
    select p.id, pc.telegram_user_id, p.language
    from public.profiles p
    join public.profile_contacts pc on pc.user_id = p.id
    where pc.telegram_user_id is not null
      and p.deleted_at is null
      and exists (select 1 from public.venue_owners o where o.user_id = p.id)
      and not exists (
        select 1 from app.owner_report_log l
        where l.owner_id = p.id and l.week_start = p_week_start
          and app.owner_report_blocks(l.status, l.updated_at))
  ),
  venues as (
    select ow.id as owner_id, v.id as venue_id, v.name_uz, v.name_ru, v.name_en, v.name_kk, v.created_at,
           app.owner_dashboard(ow.id, v.id, null, p_week_start, p_week_start + 6) as cur,
           app.owner_dashboard(ow.id, v.id, null, p_week_start - 7, p_week_start - 1) as prev
    from owners ow
    join public.venue_owners o on o.user_id = ow.id
    join public.venues v on v.id = o.venue_id
    where v.active
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'owner_id', ow.id,
      'telegram_user_id', ow.telegram_user_id,
      'language', ow.language,
      'venues', (
        select jsonb_agg(jsonb_build_object(
            'venue_id', x.venue_id,
            'name_uz', x.name_uz,
            'name_ru', x.name_ru,
            'name_en', x.name_en,
            'name_kk', x.name_kk,
            'currency', x.cur -> 'currency',
            'bookings', (x.cur ->> 'bookings_app')::bigint + (x.cur ->> 'bookings_walk_in')::bigint,
            'revenue', x.cur -> 'revenue_paid',
            'prev_bookings', (x.prev ->> 'bookings_app')::bigint + (x.prev ->> 'bookings_walk_in')::bigint,
            'prev_revenue', x.prev -> 'revenue_paid')
          order by x.created_at, x.venue_id)
        from venues x where x.owner_id = ow.id))
    order by ow.id), '[]'::jsonb)
  into v_result
  from owners ow
  where exists (select 1 from venues x where x.owner_id = ow.id);

  return v_result;
end $$;

-- As in 20261129100000_owner_reports.sql, plus: p_week_start must be a Monday.
create or replace function app.owner_report_claim(p_owner uuid, p_week_start date) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_won boolean;
begin
  if p_owner is null or p_week_start is null then raise exception 'invalid_argument'; end if;
  if extract(isodow from p_week_start) <> 1 then
    raise exception 'week_start must be a Monday' using errcode = 'invalid_parameter_value';
  end if;
  insert into app.owner_report_log as l (owner_id, week_start, status, detail, updated_at)
  values (p_owner, p_week_start, 'sending', null, now())
  on conflict (owner_id, week_start) do update
    set status = 'sending', detail = null, updated_at = now()
    where not app.owner_report_blocks(l.status, l.updated_at)
  returning true into v_won;
  return coalesce(v_won, false);
end $$;

-- ---------------------------------------------------------------------------
-- Monday job: 04:00-20:00 UTC
-- ---------------------------------------------------------------------------

-- A claim left 'sending' by a run that died is taken again after 30 minutes;
-- with the last run at 20:00 a claim made by the 18:00 or 19:00 run still
-- gets a later run. Same guard as before: nothing without pg_cron and pg_net.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron')
     and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
    create extension if not exists pg_cron;
    execute $job$
      select cron.unschedule(j.jobid) from cron.job j where j.jobname = 'actra-owner-weekly-report'
    $job$;
    execute $job$
      select cron.schedule(
        'actra-owner-weekly-report',
        '0 4-20 * * 1',
        'select app.run_owner_report()')
    $job$;
  end if;
end $$;
