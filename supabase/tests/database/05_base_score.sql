-- base_score in public_shops matches baseScore() in src/domain/ranking.ts.
begin;
set local search_path = public, extensions;
select plan(2);

insert into public.shops
  (id, name, neighborhood, address, lat, lng, category, interests, tags, community_boost, retrieved_on, published)
values
  ('test-a', 'A', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '{}', 0, '2026-11-26', true),
  ('test-b', 'B', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '{novel,family-owned}', 0, '2026-11-26', true),
  ('test-c', 'C', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '{novel}', 0.8, '2026-11-26', true),
  ('test-d', 'D', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '{novel,family-owned}', 0.6, '2026-11-26', true),
  ('test-e', 'E', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '{}', 0.13, '2026-11-26', true);

select results_eq(
  $$select id, base_score from public.public_shops where id like 'test-%' order by id$$,
  $$values ('test-a', 0.0), ('test-b', 1.0), ('test-c', 0.8), ('test-d', 1.2), ('test-e', 0.1)$$,
  'tags and boost combine and round to one decimal');

update public.ranking_weights set quality_tag = 1, boost_weight = 0;
select is((select base_score from public.public_shops where id = 'test-d'), 2.0,
  'the view follows the weights table');

select * from finish();
rollback;
