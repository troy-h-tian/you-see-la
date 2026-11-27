-- Pilot analytics: events go in only through record_event and carry no position or free text, the
-- app's key can read none of it, and the metric views give the known answers for a seeded week.
begin;
set local search_path = public, extensions;
select plan(31);

insert into public.shops
  (id, name, neighborhood, address, lat, lng, category, interests, retrieved_on, published)
values
  ('sh-1', 'Fixture Shop One', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '2026-08-01', true),
  ('sh-2', 'Fixture Shop Two', 'Test', '2 Test St', 33.96, -118.34, 'records', '{records}', '2026-08-01', true),
  ('sh-draft', 'Fixture Draft', 'Test', '3 Test St', 33.96, -118.34, 'records', '{records}', '2026-08-01', false);

-- Two event days with known answers. Each letter is one phone on one day.
insert into public.app_events (name, day, install_hash, shop_id, detail)
select name, day::date, repeat(h, 64), shop, detail
from (values
  ('app_open', '2026-08-01', 'a', null, null),
  ('stop_added', '2026-08-01', 'a', 'sh-1', null),
  ('stop_added', '2026-08-01', 'a', 'sh-2', null),
  ('app_open', '2026-08-01', 'b', null, null),
  ('stop_added', '2026-08-01', 'b', 'sh-1', null),
  ('app_open', '2026-08-01', 'c', null, null),
  ('app_open', '2026-08-01', 'd', null, null),
  ('onboarding_complete', '2026-08-01', 'd', null, null),
  ('app_open', '2026-08-02', 'a', null, null),
  ('stop_added', '2026-08-02', 'a', 'sh-1', null),
  ('stop_removed', '2026-08-02', 'a', 'sh-1', null),
  ('app_open', '2026-08-02', 'e', null, null),
  ('error', '2026-08-02', 'e', null, 'TypeError: undefined is not an object'),
  ('app_open', '2026-08-02', 'f', null, null)
) v (name, day, h, shop, detail);
insert into public.checkins (shop_id, day, install_hash)
values ('sh-1', '2026-08-01', repeat('a', 64)), ('sh-1', '2026-08-01', repeat('b', 64));

select results_eq(
  $$select visitors, visitors_adding, add_share_pct, stops_added, checkins, checkins_per_added_stop
    from pilot.daily where day = '2026-08-01'$$,
  $$values (4::bigint, 2::bigint, 50.0::numeric, 3::bigint, 2::bigint, 0.67::numeric)$$,
  'day one: 2 of 4 visitors added a stop, and 2 check-ins for 3 added stops');
select results_eq(
  $$select visitors, visitors_adding, add_share_pct, stops_added, stops_removed, checkins, checkins_per_added_stop, errors
    from pilot.daily where day = '2026-08-02'$$,
  $$values (3::bigint, 1::bigint, 33.3::numeric, 1::bigint, 1::bigint, 0::bigint, 0.00::numeric, 1::bigint)$$,
  'day two: 1 of 3, no check-ins, and one error');
select results_eq(
  $$select visitor_days, visitor_days_adding, add_share_pct, stops_added, checkins, checkins_per_added_stop, errors
    from pilot.totals$$,
  $$values (7::numeric, 3::numeric, 42.9::numeric, 4::numeric, 2::numeric, 0.50::numeric, 1::numeric)$$,
  'the totals add the days up');

-- Owners: onboarded, two weeks in, and still making changes after that.
insert into public.merchants (id, shop_id, contact, language, consent_at, link_token_hash)
values
  ('00000000-0000-4000-8000-000000000001', 'sh-1', 'one@example.test', 'en', now() - interval '20 days',
   encode(sha256(convert_to(repeat('O', 43), 'UTF8')), 'hex')),
  ('00000000-0000-4000-8000-000000000002', 'sh-2', 'two@example.test', 'en', now() - interval '20 days', null),
  ('00000000-0000-4000-8000-000000000003', 'sh-2', 'three@example.test', 'es', now() - interval '3 days', null),
  ('00000000-0000-4000-8000-000000000004', 'sh-2', 'four@example.test', 'en', null, null);
insert into public.shop_updates (shop_id, field, old_value, new_value, source, actor, changed_at)
values ('sh-1', 'hours', null, '{}', 'web-link', 'merchant:00000000-0000-4000-8000-000000000001', now() - interval '5 days');
insert into public.pending_changes (shop_id, merchant_id, field, value, created_at)
values ('sh-2', '00000000-0000-4000-8000-000000000002', 'owners_pick', '{"en": "Pick"}', now() - interval '17 days');

select results_eq(
  $$select merchant_id::text, still_updating from pilot.owner_retention order by merchant_id$$,
  $$values ('00000000-0000-4000-8000-000000000001', true),
           ('00000000-0000-4000-8000-000000000002', false),
           ('00000000-0000-4000-8000-000000000003', null::boolean)$$,
  'an owner counts as still updating only for a change two weeks or more after joining');
select results_eq(
  $$select onboarded, two_weeks_in, still_updating, still_updating_pct from pilot.owners$$,
  $$values (3::bigint, 2::bigint, 1::bigint, 50.0::numeric)$$,
  '3 onboarded, 2 of them two weeks in, 1 still updating');

-- This week's numbers for a shop, on the owner page and in the team's view.
insert into public.app_events (name, day, install_hash, shop_id)
select name, (now() at time zone 'America/Los_Angeles')::date, repeat(h, 64), 'sh-1'
from (values
  ('stop_recommended', 'c'), ('stop_recommended', 'd'), ('stop_recommended', 'e'),
  ('stop_added', 'c'), ('stop_added', 'c'), ('stop_added', 'd'), ('alert_shown', 'c')
) v (name, h);
insert into public.checkins (shop_id, day, install_hash)
values ('sh-1', (now() at time zone 'America/Los_Angeles')::date, repeat('c', 64));
select results_eq(
  $$select recommended, added, alerts_shown, checkins, owner_linked from pilot.shop_week where shop_id = 'sh-1'$$,
  $$values (3::bigint, 2::bigint, 1::bigint, 1::bigint, true)$$,
  'the shop''s week: 3 recommendations, 2 visitors added it (one twice), 1 alert, 1 check-in');
select is_empty($$select 1 from pilot.shop_week where shop_id = 'sh-draft'$$, 'unpublished shops are left out');

set local role anon;
select is((public.owner_page(repeat('O', 43)) -> 'week' ->> 'added'), '2',
  'the owner page now says 2 visitors added the shop to their day');

-- What the app may send.
select is(public.record_event('app_open', repeat('1', 64)), true, 'an app_open is recorded');
select is(public.record_event('stop_added', repeat('1', 64), 'sh-1'), true, 'a stop_added with its shop is recorded');
select is(public.record_event('error', repeat('1', 64), null, 'TypeError: x is not a function'), true,
  'an error with its kind is recorded');
select throws_ok($$select public.record_event('page_view', repeat('1', 64))$$, 'PT400', null,
  'an event the app doesn''t define is refused');
select throws_ok($$select public.record_event('app_open', 'not-a-hash')$$, 'PT400', null,
  'a malformed install hash is refused');
select throws_ok($$select public.record_event('error', repeat('1', 64), null, 'at 34.0522, -118.2437')$$, 'PT400', null,
  'error text with any digit is refused, so it can''t carry a coordinate');
select throws_ok($$select public.record_event('error', repeat('1', 64), null, repeat('x', 121))$$, 'PT400', null,
  'error text longer than 120 characters is refused');
select throws_ok($$select public.record_event('app_open', repeat('1', 64), null, 'note')$$, 'PT400', null,
  'only errors carry text');
select throws_ok($$select public.record_event('app_open', repeat('1', 64), 'sh-1')$$, 'PT400', null,
  'an app_open carries no shop');
select throws_ok($$select public.record_event('stop_added', repeat('1', 64))$$, 'PT400', null,
  'a stop_added needs its shop');
select is(public.record_event('stop_added', repeat('1', 64), 'sh-draft'), false, 'an unpublished shop is ignored');
select is(public.record_event('checkin', repeat('1', 64), 'no-such-shop'), false, 'an unknown shop is ignored');
select is_empty($$
  select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'record_event'
    and exists (select 1 from unnest(p.proargnames) a where a ~* 'lat|lng|lon|location|position|name_|email|phone|device')
$$, 'record_event takes no position, contact or device argument');

-- What the app's key can't do.
select throws_ok($$select * from public.app_events$$, '42501', null, 'anon cannot read events');
select throws_ok($$insert into public.app_events (name, day, install_hash) values ('app_open', current_date, repeat('1', 64))$$,
  '42501', null, 'anon cannot insert events directly');
select throws_ok($$select * from pilot.daily$$, '42501', null, 'anon cannot read the daily metrics');
select throws_ok($$select * from pilot.owner_retention$$, '42501', null, 'anon cannot read owner retention');
select lives_ok($$select public.record_event('app_open', repeat('2', 64)) from generate_series(1, 300)$$,
  'one phone can send many events in a day');
select is(public.record_event('app_open', repeat('2', 64)), false, 'but the 301st that day is dropped');
reset role;
select is((select count(*)::int from public.app_events where install_hash = repeat('2', 64)), 300,
  'and only 300 are stored');

select is(
  (select array_agg(column_name::text order by column_name::text) from information_schema.columns
   where table_schema = 'public' and table_name = 'app_events'),
  array['created_at', 'day', 'detail', 'id', 'install_hash', 'name', 'shop_id'],
  'the events table has no column for a position, a device or a person');

delete from public.shops where id = 'sh-2';
select is((select count(*)::int from public.app_events where shop_id is null and name = 'stop_added'), 1,
  'deleting a shop keeps its events, without the shop');
select is((select stops_added from pilot.daily where day = '2026-08-01'), 3::bigint, 'so the metrics still add up');

select * from finish();
rollback;
