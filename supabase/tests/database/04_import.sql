-- Rerunning the open-data import updates imported fields and never overwrites an edit.
begin;
set local search_path = public, extensions;
select plan(13);

create temporary table fixture (record jsonb) on commit drop;
insert into fixture values ($json${
  "id": "test-import", "name": "Test Import Co.", "neighborhood": "Test", "address": "1 Test St",
  "location": {"lat": 33.96, "lng": -118.34}, "category": "records", "interests": ["records"],
  "tags": ["novel"], "priceLevel": 2, "hours": null, "ownersPick": null, "languagesSpoken": ["en"],
  "website": null, "photo": null, "communityBoost": 0.6,
  "source": {"osmId": "node/99", "retrievedOn": "2026-11-26"}, "reviewed": {"by": "test", "on": "2026-11-26"}
}$json$);

select ok(has_function_privilege('service_role', 'public.import_shop(jsonb, text)', 'execute'),
  'the service key can run the import');
select ok(not has_function_privilege('anon', 'public.import_shop(jsonb, text)', 'execute'),
  'the app key cannot');

select is(public.import_shop((select record from fixture)), 'inserted', 'a new shop is inserted');
select is((select published from public.shops where id = 'test-import'), true, 'and published');
select is(public.import_shop((select record from fixture)), 'unchanged', 'the same record changes nothing');
select is((select count(*)::int from public.shop_updates where shop_id = 'test-import'), 1,
  'and logs nothing new');

-- The owner renames the shop through their private link; the team fixes the hours.
update public.shops set name = 'Owner Name' where id = 'test-import';
insert into public.shop_updates (shop_id, field, old_value, new_value, source, actor)
  values ('test-import', 'name', '"Test Import Co."', '"Owner Name"', 'web-link', 'merchant');
update public.shops set hours = '{"0":[],"1":[],"2":[],"3":[],"4":[],"5":[],"6":[{"open":600,"close":1080}]}'
  where id = 'test-import';
insert into public.shop_updates (shop_id, field, new_value, source, actor)
  values ('test-import', 'hours', '{}', 'team', 'test');
update public.shops set published = false where id = 'test-import';

select is(public.import_shop((select record || $j${
  "name": "Test Import Renamed", "address": "9 New St", "hours": null,
  "source": {"osmId": "node/99", "retrievedOn": "2026-12-01"}
}$j$ from fixture)), 'updated', 'a newer record updates the shop');
select is((select name from public.shops where id = 'test-import'), 'Owner Name', 'the owner''s name is kept');
select isnt((select hours from public.shops where id = 'test-import'), null, 'the team''s hours are kept');
select is((select address from public.shops where id = 'test-import'), '9 New St', 'an unedited field is updated');
select is((select retrieved_on from public.shops where id = 'test-import'), '2026-12-01'::date,
  'and so is the retrieval date');
select is((select published from public.shops where id = 'test-import'), false,
  'the import never republishes a shop the team hid');
select results_eq(
  $$select field, source from public.shop_updates where shop_id = 'test-import' and source = 'open-data' order by id$$,
  $$values ('created', 'open-data'), ('address', 'open-data'), ('retrieved_on', 'open-data')$$,
  'each imported change is logged');

select * from finish();
rollback;
