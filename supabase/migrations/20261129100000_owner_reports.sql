-- Weekly owner report (Milestone 9).
--
-- Every Monday the Telegram bot sends each venue owner last week's bookings
-- and revenue per venue next to the week before. This migration is the
-- database side: the report data (numbers taken from app.owner_dashboard so
-- they always equal the owner's dashboard), a log that lets each owner get
-- one report per week even when the job runs again or two runs overlap,
-- service-only wrappers for the edge function, and the Monday job that calls
-- it. The edge function decides which week to report and sends the text.

-- ---------------------------------------------------------------------------
-- Log: one row per owner and reported week
-- ---------------------------------------------------------------------------

-- 'sending' = claimed by a run that has not finished yet; a claim older than
-- 30 minutes is treated as abandoned and may be taken again. 'sent' and
-- 'failed' are final for that week (failed = Telegram refused for good).
create table app.owner_report_log (
  owner_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  status text not null check (status in ('sending', 'sent', 'failed')),
  detail text,
  updated_at timestamptz not null default now(),
  primary key (owner_id, week_start)
);

revoke all on table app.owner_report_log from public, anon, authenticated;

-- The one rule for "this log row still blocks the owner this week", shared by
-- the report and the claim so the report never lists an owner the claim
-- would refuse.
create function app.owner_report_blocks(p_status text, p_updated_at timestamptz) returns boolean
language sql stable
set search_path = ''
as $$ select p_status <> 'sending' or p_updated_at >= now() - interval '30 minutes' $$;

-- ---------------------------------------------------------------------------
-- Report data
-- ---------------------------------------------------------------------------

-- [{ owner_id, telegram_user_id, language, venues: [{ venue_id, name_uz,
--    name_ru, name_en, name_kk, currency, bookings, revenue, prev_bookings,
--    prev_revenue }] }]
-- for every owner (a venue_owners row) with a Telegram id, a profile that is
-- not deleted, at least one active venue, and no blocking log row for
-- p_week_start. Week = p_week_start..p_week_start + 6, the week before =
-- p_week_start - 7..p_week_start - 1, in venue wall-clock days as the
-- dashboard counts them. bookings = bookings_app + bookings_walk_in,
-- revenue = revenue_paid, currency = the venue's (never converted).
-- language is the profile's, null when unset (the bot falls back).
create function app.owner_weekly_report(p_week_start date) returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if p_week_start is null then raise exception 'invalid_argument'; end if;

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

-- ---------------------------------------------------------------------------
-- Claim and finish
-- ---------------------------------------------------------------------------

-- Takes the owner's report for the week: true when this caller won and must
-- send it, false when another run holds a fresh claim or the week is done.
-- One statement, so overlapping runs cannot both win.
create function app.owner_report_claim(p_owner uuid, p_week_start date) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_won boolean;
begin
  if p_owner is null or p_week_start is null then raise exception 'invalid_argument'; end if;
  insert into app.owner_report_log as l (owner_id, week_start, status, detail, updated_at)
  values (p_owner, p_week_start, 'sending', null, now())
  on conflict (owner_id, week_start) do update
    set status = 'sending', detail = null, updated_at = now()
    where not app.owner_report_blocks(l.status, l.updated_at)
  returning true into v_won;
  return coalesce(v_won, false);
end $$;

-- Records how a claimed report ended: 'sent' or 'failed' (with an optional
-- detail, cut to 1000 characters). Only a row still 'sending' moves, so a
-- late run never rewrites a finished week.
create function app.owner_report_finish(p_owner uuid, p_week_start date, p_status text, p_detail text) returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_owner is null or p_week_start is null or p_status is null or p_status not in ('sent', 'failed') then
    raise exception 'invalid_argument';
  end if;
  update app.owner_report_log l
  set status = p_status, detail = left(p_detail, 1000), updated_at = now()
  where l.owner_id = p_owner and l.week_start = p_week_start and l.status = 'sending';
end $$;

-- ---------------------------------------------------------------------------
-- Monday job
-- ---------------------------------------------------------------------------

-- Settings for scheduled HTTP calls, set by hand per environment (never in
-- git): owner_report_url = the owner-weekly-report function URL,
-- owner_report_secret = OWNER_REPORT_SECRET.
create table app.job_settings (
  key text primary key,
  value text
);

revoke all on table app.job_settings from public, anon, authenticated;

-- Asks the edge function to send this week's reports. Does nothing when a
-- setting is missing or pg_net is not installed (plain Postgres in tests).
-- The edge function sends and logs; repeated hourly runs only reach owners
-- not yet claimed.
create function app.run_owner_report() returns void
language plpgsql
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select s.value into v_url from app.job_settings s where s.key = 'owner_report_url';
  select s.value into v_secret from app.job_settings s where s.key = 'owner_report_secret';
  if coalesce(v_url, '') = '' or coalesce(v_secret, '') = '' then return; end if;
  if not exists (select 1 from pg_catalog.pg_extension e where e.extname = 'pg_net') then return; end if;

  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := $4)'
  using v_url,
        '{}'::jsonb,
        jsonb_build_object('Content-Type', 'application/json', 'x-actra-cron-secret', v_secret),
        120000;
end $$;

-- Mondays, every hour 04:00-18:00 UTC, where pg_cron and pg_net exist (as in
-- jobs.sql); the later runs pick up anyone an earlier run missed.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron')
     and exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net;
    create extension if not exists pg_cron;
    execute $job$
      select cron.schedule(
        'actra-owner-weekly-report',
        '0 4-18 * * 1',
        'select app.run_owner_report()')
    $job$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- What the edge function calls, with the service role key only.
-- ---------------------------------------------------------------------------

create function public.owner_weekly_report_service(p_week_start date) returns jsonb
language sql stable security definer
set search_path = ''
as $$ select app.owner_weekly_report(p_week_start) $$;

create function public.owner_report_claim_service(p_owner uuid, p_week_start date) returns boolean
language sql security definer
set search_path = ''
as $$ select app.owner_report_claim(p_owner, p_week_start) $$;

create function public.owner_report_finish_service(p_owner uuid, p_week_start date, p_status text, p_detail text)
returns void
language sql security definer
set search_path = ''
as $$ select app.owner_report_finish(p_owner, p_week_start, p_status, p_detail) $$;

revoke all on function
  public.owner_weekly_report_service(date),
  public.owner_report_claim_service(uuid, date),
  public.owner_report_finish_service(uuid, date, text, text)
from public, anon, authenticated;

grant execute on function
  public.owner_weekly_report_service(date),
  public.owner_report_claim_service(uuid, date),
  public.owner_report_finish_service(uuid, date, text, text)
to service_role;
