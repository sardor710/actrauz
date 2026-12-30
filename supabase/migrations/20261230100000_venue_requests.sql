-- Venue owners asking to be connected, collected by the Telegram bot
-- (functions/_shared/venue_request_core.ts) and passed on to the admins.

create table public.venue_requests (
  id uuid primary key default gen_random_uuid(),
  telegram_user_id bigint not null,
  chat_id bigint not null,
  username text,
  language text not null check (language in ('uz', 'ru', 'kk', 'en')),
  -- The answer the bot is waiting for; 'sent' once complete.
  step text not null default 'name' check (step in ('name', 'city', 'phone', 'sent')),
  venue_name text check (char_length(venue_name) between 2 and 100),
  city text check (char_length(city) between 2 and 100),
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  check (step <> 'sent' or (venue_name is not null and city is not null and phone is not null and sent_at is not null))
);
-- One unfinished request per person.
create unique index venue_requests_open_idx on public.venue_requests (telegram_user_id) where step <> 'sent';
create index venue_requests_telegram_idx on public.venue_requests (telegram_user_id, sent_at);

-- No policy and no grant: only the bot, with the service role, touches it.
alter table public.venue_requests enable row level security;
revoke all on table public.venue_requests from anon, authenticated;
grant all on table public.venue_requests to service_role;

-- Account deletion removes the contact row (app.delete_account); the
-- person's requests go with it.
create function app.forget_venue_requests() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  delete from public.venue_requests r
  where r.telegram_user_id = old.telegram_user_id or r.phone = old.phone;
  return old;
end $$;
revoke all on function app.forget_venue_requests() from public;

create trigger forget_venue_requests after delete on public.profile_contacts
  for each row execute function app.forget_venue_requests();

-- What the privacy policy promises: unfinished requests go after a day,
-- sent ones after 180 days.
create function app.purge_venue_requests(p_now timestamptz) returns void
language sql security definer
set search_path = ''
as $$
  delete from public.venue_requests r
  where (r.step <> 'sent' and r.updated_at < p_now - interval '1 day')
     or (r.step = 'sent' and r.sent_at < p_now - interval '180 days');
$$;
revoke all on function app.purge_venue_requests(timestamptz) from public;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    execute $job$
      select cron.schedule(
        'actra-purge-venue-requests',
        '20 * * * *',
        'select app.purge_venue_requests(now())')
    $job$;
  end if;
end $$;
