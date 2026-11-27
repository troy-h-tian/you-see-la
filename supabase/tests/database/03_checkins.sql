-- Check-ins go only through record_checkin, one per install per shop per Los Angeles day.
begin;
set local search_path = public, extensions;
select plan(9);

insert into public.shops
  (id, name, neighborhood, address, lat, lng, category, interests, retrieved_on, published)
values
  ('test-shop', 'Test Shop', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', true),
  ('test-draft', 'Test Draft', 'Test', '2 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', false);

set local role anon;
select throws_ok(
  $$insert into public.checkins (shop_id, day, install_hash) values ('test-shop', current_date, repeat('a', 64))$$,
  '42501', null, 'anon cannot insert a check-in directly');
select is(public.record_checkin('test-shop', repeat('a', 64)), true, 'the first check-in of the day counts');
select is(public.record_checkin('test-shop', repeat('a', 64)), false, 'a second one the same day is rejected');
select is(public.record_checkin('test-shop', repeat('b', 64)), true, 'another install can still check in');
select throws_ok($$select public.record_checkin('test-draft', repeat('a', 64))$$, 'P0002', null,
  'an unpublished shop takes no check-ins');
select throws_ok($$select public.record_checkin('test-shop', 'not-a-hash')$$, '23514', null,
  'a malformed install hash is rejected');
reset role;

select is((select count(*)::int from public.checkins where shop_id = 'test-shop'), 2, 'two check-ins are stored');
select is((select min(day) from public.checkins), (now() at time zone 'America/Los_Angeles')::date,
  'they count on the Los Angeles day');

update public.checkins set day = day - 1;
set local role anon;
select is(public.record_checkin('test-shop', repeat('a', 64)), true, 'the same install can check in the next day');
reset role;

select * from finish();
rollback;
