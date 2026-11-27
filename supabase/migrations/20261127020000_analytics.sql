-- Anonymous usage counts for the pilot, kept in our own database (no third-party tracker). Each
-- event carries its name, the Los Angeles day, the phone's one-day install hash (as for
-- check-ins) and, for shop events, the shop id. Never a position, a name or a device id.
-- docs/PRIVACY.md lists what is sent; docs/PILOT.md explains the metric views.

create table public.app_events (
  id bigint generated always as identity primary key,
  name text not null check (name in (
    'app_open', 'onboarding_complete', 'stop_recommended', 'stop_added', 'stop_removed',
    'alert_shown', 'checkin', 'error'
  )),
  day date not null,
  install_hash text not null check (install_hash ~ '^[0-9a-f]{64}$'),
  shop_id text references public.shops (id) on delete set null,
  -- Only for 'error': the error's kind and first line, with every digit removed on the phone, so
  -- it can't hold a coordinate. The check repeats that rule.
  detail text check (char_length(detail) <= 120 and detail !~ '[0-9]'),
  created_at timestamptz not null default now(),
  check ((name = 'error') or detail is null),
  -- Shop events need a shop when recorded (record_event checks); it becomes null if the shop is
  -- later deleted, so the counts survive.
  check (name not in ('app_open', 'onboarding_complete', 'error') or shop_id is null)
);
create index app_events_day on public.app_events (day, name);
create index app_events_shop on public.app_events (shop_id, day) where shop_id is not null;

alter table public.app_events enable row level security;
revoke all on public.app_events from anon, authenticated;

-- An install sends at most this many events a day; past it they are dropped, so one stuck phone
-- can't fill the free plan's database.
create function public.record_event(
  p_name text,
  p_install_hash text,
  p_shop_id text default null,
  p_detail text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Los_Angeles')::date;
begin
  if (p_shop_id is null) <> (p_name in ('app_open', 'onboarding_complete', 'error')) then
    raise exception 'invalid_event' using errcode = 'PT400';
  end if;
  if (select count(*) from public.app_events
      where day = today and install_hash = p_install_hash) >= 300 then
    return false;
  end if;
  if p_shop_id is not null
     and not exists (select 1 from public.shops where id = p_shop_id and published) then
    return false;
  end if;
  insert into public.app_events (name, day, install_hash, shop_id, detail)
  values (p_name, today, p_install_hash, p_shop_id, p_detail);
  return true;
exception
  when check_violation then
    raise exception 'invalid_event' using errcode = 'PT400';
end;
$$;
grant execute on function public.record_event(text, text, text, text) to anon, authenticated;

-- The owner page's "N visitors added you to their day": visitors who added the shop this week,
-- one per phone per day.
create or replace function public.owner_page(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  m public.merchants := private.merchant_for_token(p_token);
  s public.shops;
  week_start date := date_trunc('week', private.la_today())::date;
  corridor_shops int;
  corridor_checkins int;
begin
  select * into s from public.shops where id = m.shop_id;
  select count(distinct c.shop_id), count(*) into corridor_shops, corridor_checkins
  from public.checkins c join public.shops cs on cs.id = c.shop_id and cs.published
  where c.day >= week_start;
  return jsonb_build_object(
    'language', m.language,
    'today', private.la_today(),
    'shop', jsonb_build_object(
      'id', s.id,
      'name', s.name,
      'neighborhood', s.neighborhood,
      'address', s.address,
      'hours', s.hours,
      'specialDay', s.special_day,
      'ownersPick', s.owners_pick,
      'hasPhoto', s.photo is not null,
      'published', s.published
    ),
    'pending', coalesce((
      select jsonb_agg(jsonb_build_object('field', c.field, 'sentAt', c.created_at) order by c.id)
      from public.pending_changes c
      where c.merchant_id = m.id and c.status = 'pending'
    ), '[]'::jsonb),
    'week', jsonb_build_object(
      'since', week_start,
      'checkins', (select count(*) from public.checkins c where c.shop_id = s.id and c.day >= week_start),
      'added', (
        select count(distinct (e.day, e.install_hash)) from public.app_events e
        where e.shop_id = s.id and e.name = 'stop_added' and e.day >= week_start
      ),
      'corridor', case when corridor_shops >= 5
        then jsonb_build_object('shops', corridor_shops, 'checkins', corridor_checkins)
      end
    )
  );
end;
$$;

-- The pilot metrics. The pilot schema isn't exposed through the API, and the app's key can't
-- use it; the team reads these views in the dashboard's SQL editor. A "visitor" is one phone on
-- one day, because the install hash changes every day by design.
create schema pilot;
revoke all on schema pilot from public, anon, authenticated;

create view pilot.daily as
with visitors as (
  select
    day,
    count(distinct install_hash) as visitors,
    count(distinct install_hash) filter (where name = 'stop_added') as visitors_adding,
    count(distinct install_hash) filter (where name = 'onboarding_complete') as onboarded,
    count(*) filter (where name = 'stop_added') as stops_added,
    count(*) filter (where name = 'stop_removed') as stops_removed,
    count(*) filter (where name = 'alert_shown') as alerts_shown,
    count(*) filter (where name = 'error') as errors
  from public.app_events
  group by day
),
checkins as (
  select day, count(*) as checkins from public.checkins group by day
)
select
  coalesce(v.day, c.day) as day,
  coalesce(v.visitors, 0) as visitors,
  coalesce(v.onboarded, 0) as onboarded,
  coalesce(v.visitors_adding, 0) as visitors_adding,
  round(100.0 * v.visitors_adding / nullif(v.visitors, 0), 1) as add_share_pct,
  coalesce(v.stops_added, 0) as stops_added,
  coalesce(v.stops_removed, 0) as stops_removed,
  coalesce(c.checkins, 0) as checkins,
  round(coalesce(c.checkins, 0)::numeric / nullif(v.stops_added, 0), 2) as checkins_per_added_stop,
  coalesce(v.alerts_shown, 0) as alerts_shown,
  coalesce(v.errors, 0) as errors
from visitors v
full join checkins c on c.day = v.day;

create view pilot.totals as
select
  sum(visitors) as visitor_days,
  sum(visitors_adding) as visitor_days_adding,
  round(100.0 * sum(visitors_adding) / nullif(sum(visitors), 0), 1) as add_share_pct,
  sum(stops_added) as stops_added,
  sum(checkins) as checkins,
  round(sum(checkins) / nullif(sum(stops_added), 0), 2) as checkins_per_added_stop,
  sum(errors) as errors
from pilot.daily;

-- One row per owner with recorded consent. still_updating is null until two weeks have passed.
create view pilot.owner_retention as
with changes as (
  select substring(actor from 10)::uuid as merchant_id, changed_at as at
  from public.shop_updates where source = 'web-link' and actor like 'merchant:%'
  union all
  select merchant_id, created_at from public.pending_changes
)
select
  m.id as merchant_id,
  m.shop_id,
  m.consent_at,
  m.revoked_at,
  (select max(c.at) from changes c where c.merchant_id = m.id) as last_change_at,
  case when m.consent_at <= now() - interval '14 days' then exists (
    select 1 from changes c where c.merchant_id = m.id and c.at >= m.consent_at + interval '14 days'
  ) end as still_updating
from public.merchants m
where m.consent_at is not null;

create view pilot.owners as
select
  count(*) as onboarded,
  count(*) filter (where still_updating is not null) as two_weeks_in,
  count(*) filter (where still_updating) as still_updating,
  round(100.0 * count(*) filter (where still_updating)
    / nullif(count(*) filter (where still_updating is not null), 0), 1) as still_updating_pct
from pilot.owner_retention;

-- Each published shop this week: the numbers on its owner page, and the funnel behind them.
create view pilot.shop_week as
with week as (
  select date_trunc('week', (now() at time zone 'America/Los_Angeles')::date)::date as since
)
select
  s.id as shop_id,
  s.name,
  w.since,
  (select count(*) from public.app_events e
    where e.shop_id = s.id and e.name = 'stop_recommended' and e.day >= w.since) as recommended,
  (select count(distinct (e.day, e.install_hash)) from public.app_events e
    where e.shop_id = s.id and e.name = 'stop_added' and e.day >= w.since) as added,
  (select count(*) from public.app_events e
    where e.shop_id = s.id and e.name = 'alert_shown' and e.day >= w.since) as alerts_shown,
  (select count(*) from public.checkins c where c.shop_id = s.id and c.day >= w.since) as checkins,
  exists (select 1 from public.merchants m
    where m.shop_id = s.id and m.consent_at is not null and m.revoked_at is null) as owner_linked
from public.shops s
cross join week w
where s.published;
