-- What anon (the app's key) can and can't reach.
begin;
set local search_path = public, extensions;
select plan(14);

insert into public.venues values ('test-venue', 'Test Venue', 33.95, -118.34);
insert into public.events values
  ('test-event', '{"en": "Test event"}', 'test-venue', '2028-07-22T18:00:00-07:00', true);
insert into public.shops
  (id, name, neighborhood, address, lat, lng, category, interests, tags, community_boost, retrieved_on, published)
values
  ('test-published', 'Test Published', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '{family-owned}', 0.8, '2026-11-26', true),
  ('test-hidden', 'Test Hidden', 'Test', '2 Test St', 33.96, -118.34, 'records', '{records}', '{}', 0.5, '2026-11-26', false);
insert into public.merchants (shop_id, contact) values ('test-published', 'owner@example.test');
insert into public.shop_updates (shop_id, field, new_value, source, actor)
  values ('test-published', 'name', '"Test Published"', 'team', 'test');

set local role anon;
select throws_ok('select * from public.merchants', '42501', null, 'anon cannot read merchants');
select throws_ok('select * from public.shop_updates', '42501', null, 'anon cannot read the audit log');
select throws_ok('select * from public.shops', '42501', null, 'anon cannot read the shops table');
select throws_ok('select community_boost from public.shops', '42501', null, 'anon cannot read the boost column');
select throws_ok('select * from public.ranking_weights', '42501', null, 'anon cannot read the weights');
select throws_ok('select * from public.checkins', '42501', null, 'anon cannot read check-ins');
select throws_ok($$insert into public.merchants (shop_id, contact) values ('test-published', 'x')$$,
  '42501', null, 'anon cannot add a merchant');
select throws_ok($$update public.events set is_demo = false$$, '42501', null, 'anon cannot change events');
select results_eq(
  $$select id from public.public_shops where id like 'test-%'$$,
  $$values ('test-published')$$,
  'anon sees published shops only');
select is((select base_score from public.public_shops where id = 'test-published'), 0.8,
  'anon gets the rounded base score');
select results_eq($$select id from public.venues where id = 'test-venue'$$, $$values ('test-venue')$$,
  'anon reads venues');
select results_eq($$select id from public.events where id = 'test-event'$$, $$values ('test-event')$$,
  'anon reads events');
reset role;

set local role authenticated;
select throws_ok('select * from public.merchants', '42501', null, 'a signed-in user cannot read merchants either');
select throws_ok('select * from public.shops', '42501', null, 'or the shops table');
reset role;

select * from finish();
rollback;
