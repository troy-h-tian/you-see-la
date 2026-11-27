-- Owner links: a token reaches only its own shop, a wrong or revoked one reaches nothing, hours
-- apply at once, picks and photos wait for the team, and other shops show only in aggregate.
begin;
set local search_path = public, extensions;
select plan(41);

create temporary table t (name text primary key, token text, hash text);
insert into t
select name, token, encode(sha256(convert_to(token, 'UTF8')), 'hex')
from (values
  ('a', repeat('A', 43)), ('b', repeat('B', 43)), ('revoked', repeat('R', 43)),
  ('noconsent', repeat('N', 43)), ('es', repeat('E', 43)), ('busy', repeat('Z', 43)),
  ('nohours', repeat('H', 43))
) v (name, token);
grant select on t to anon;

insert into public.shops
  (id, name, neighborhood, address, lat, lng, category, interests, retrieved_on, published, hours)
values
  ('shop-a', 'Fixture Shop A', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', true,
   '{"0":[],"1":[{"open":600,"close":1080}],"2":[{"open":600,"close":1080}],"3":[{"open":600,"close":1080}],"4":[{"open":600,"close":1080}],"5":[{"open":600,"close":1080}],"6":[]}'),
  ('shop-b', 'Fixture Shop B', 'Test', '2 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', true,
   '{"0":[],"1":[{"open":540,"close":1020}],"2":[],"3":[],"4":[],"5":[],"6":[]}'),
  ('shop-c', 'Fixture Shop C', 'Test', '3 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', true, null),
  ('shop-d', 'Fixture Shop D', 'Test', '4 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', true, null),
  ('shop-e', 'Fixture Shop E', 'Test', '5 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', true, null);

insert into public.merchants (shop_id, contact, language, consent_at, link_token_hash, revoked_at)
select shop, 'owner@example.test', lang, consent, (select hash from t where name = token_name), revoked
from (values
  ('shop-a', 'en', now(), 'a', null::timestamptz),
  ('shop-b', 'en', now(), 'b', null),
  ('shop-b', 'en', now(), 'revoked', now()),
  ('shop-a', 'en', null, 'noconsent', null),
  ('shop-c', 'es', now(), 'es', null),
  ('shop-d', 'en', now(), 'busy', null),
  ('shop-e', 'en', now(), 'nohours', null)
) v (shop, lang, consent, token_name, revoked);

create temporary table week_hours as select
  '{"0":[],"1":[{"open":480,"close":960}],"2":[{"open":480,"close":960}],"3":[],"4":[],"5":[],"6":[{"open":1200,"close":1560}]}'::jsonb as h;
grant select on week_hours to anon;

set local role anon;

-- Wrong, revoked or unconsented links reach nothing.
select throws_ok($$select public.owner_page('not-a-token')$$, 'PT404', null, 'a malformed token is refused');
select throws_ok($$select public.owner_page(repeat('Q', 43))$$, 'PT404', null, 'an unknown token is refused');
select throws_ok($$select public.owner_page((select token from t where name = 'revoked'))$$, 'PT404', null,
  'a revoked token is refused');
select throws_ok($$select public.owner_page((select token from t where name = 'noconsent'))$$, 'PT404', null,
  'a link without recorded consent is refused');
select throws_ok($$select public.owner_set_hours((select token from t where name = 'revoked'), (select h from week_hours))$$,
  'PT404', null, 'a revoked token cannot change hours');
select throws_ok($$select public.owner_set_today(repeat('Q', 43), '[]')$$, 'PT404', null,
  'an unknown token cannot close a shop for the day');
select throws_ok($$select public.owner_suggest_pick((select token from t where name = 'revoked'), 'Try the jazz')$$,
  'PT404', null, 'a revoked token cannot send a pick');
select throws_ok('select * from public.pending_changes', '42501', null, 'anon cannot read the moderation queue');

-- A token reaches its own shop.
select is((public.owner_page((select token from t where name = 'a')) -> 'shop' ->> 'id'), 'shop-a',
  'token A opens shop A');
select is((public.owner_page((select token from t where name = 'b')) -> 'shop' ->> 'id'), 'shop-b',
  'token B opens shop B');
select is_empty($$
  select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname like 'owner_%'
    and exists (select 1 from unnest(p.proargnames) a where a ilike '%shop%')
$$, 'no owner function takes a shop id, so a token can only name its own shop');

-- Hours apply at once, to that shop only.
select lives_ok($$select public.owner_set_hours((select token from t where name = 'a'), (select h from week_hours))$$,
  'token A sets its weekly hours');
reset role;
select is((select hours from public.shops where id = 'shop-a'), (select h from week_hours), 'shop A has the new hours');
select is((select hours -> '1' from public.shops where id = 'shop-b'), '[{"open":540,"close":1020}]'::jsonb,
  'shop B is untouched');
select is((select source || ' ' || actor from public.shop_updates where shop_id = 'shop-a' and field = 'hours'),
  'web-link merchant:' || (select id from public.merchants where link_token_hash = (select hash from t where name = 'a')),
  'the change is logged as the owner''s, through the web link');
select is((select hours from public.public_shops where id = 'shop-a'), (select h from week_hours),
  'the app reads the new hours at once');
set local role anon;

select throws_ok($$select public.owner_set_hours((select token from t where name = 'a'),
  jsonb_set((select h from week_hours), '{1}', '[{"open":960,"close":480}]'))$$,
  'PT400', null, 'closing before opening is refused');
select throws_ok($$select public.owner_set_hours((select token from t where name = 'a'),
  jsonb_set((select h from week_hours), '{1}', '[{"open":480,"close":2000}]'))$$,
  'PT400', null, 'a day longer than 24 hours is refused');
select throws_ok($$select public.owner_set_hours((select token from t where name = 'a'), '{"1":[]}')$$,
  'PT400', null, 'a week missing days is refused');
select throws_ok($$select public.owner_set_hours((select token from t where name = 'a'),
  jsonb_set((select h from week_hours), '{2}', '[5]'))$$,
  'PT400', null, 'a period that is not an object is refused');

-- Today only.
select lives_ok($$select public.owner_set_today((select token from t where name = 'a'), '[]')$$,
  'token A closes shop A for today');
select is((select hours -> extract(dow from (now() at time zone 'America/Los_Angeles'))::int::text
           from public.public_shops where id = 'shop-a'), '[]'::jsonb, 'the app sees shop A closed today');
reset role;
select is((select hours from public.shops where id = 'shop-a'), (select h from week_hours),
  'the usual hours are kept for the rest of the week');
set local role anon;
select lives_ok($$select public.owner_set_today((select token from t where name = 'a'), '[{"open":720,"close":900}]')$$,
  'token A sets different hours for today');
select is((select hours -> extract(dow from (now() at time zone 'America/Los_Angeles'))::int::text
           from public.public_shops where id = 'shop-a'), '[{"open":720,"close":900}]'::jsonb,
  'the app sees today''s hours');
select lives_ok($$select public.owner_set_today((select token from t where name = 'a'), null)$$,
  'token A goes back to the usual hours');
select is((select hours from public.public_shops where id = 'shop-a'), (select h from week_hours),
  'the app sees the usual hours again');
select throws_ok($$select public.owner_set_today((select token from t where name = 'nohours'), '[]')$$,
  'PT409', null, 'a shop with no hours yet must add its usual hours first');

-- Picks and photos wait for the team.
select lives_ok($$select public.owner_suggest_pick((select token from t where name = 'es'), '  Prueba el café de olla  ')$$,
  'a Spanish-speaking owner sends a pick');
select lives_ok($$select public.owner_add_photo((select token from t where name = 'es'),
  (select hash from t where name = 'es') || '/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg')$$,
  'and a photo from their own folder');
select throws_ok($$select public.owner_add_photo((select token from t where name = 'es'),
  (select hash from t where name = 'a') || '/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg')$$,
  'PT400', null, 'a photo from another link''s folder is refused');
select is((select owners_pick from public.public_shops where id = 'shop-c'), null, 'the pick is not live yet');
select is((public.owner_page((select token from t where name = 'es')) -> 'pending' -> 0 ->> 'field'), 'owners_pick',
  'the owner sees it waiting for review');
reset role;
select is((select value from public.pending_changes where shop_id = 'shop-c' and field = 'owners_pick'),
  '{"es": "Prueba el café de olla"}'::jsonb, 'the queue holds the trimmed text under the owner''s language');
select throws_ok($$update public.pending_changes set status = 'approved' where shop_id = 'shop-c' and field = 'owners_pick'$$,
  null, null, 'approving without the English text is refused');
update public.pending_changes set value = value || '{"en": "Try the café de olla"}', status = 'approved', decided_by = 'troy'
where shop_id = 'shop-c' and field = 'owners_pick';
update public.pending_changes set status = 'approved' where shop_id = 'shop-c' and field = 'photo';
select is((select owners_pick from public.public_shops where id = 'shop-c'),
  '{"en": "Try the café de olla", "es": "Prueba el café de olla"}'::jsonb, 'once approved, the pick is live');
select is((select photo ->> 'asset' from public.public_shops where id = 'shop-c'),
  'storage:owner-photos/' || (select hash from t where name = 'es') || '/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg',
  'and so is the photo');

-- Rate limit and the cross-shop figure.
set local role anon;
select lives_ok($$select public.owner_suggest_pick((select token from t where name = 'busy'), 'Pick ' || n)
  from generate_series(1, 20) n$$, 'twenty changes in an hour go through');
select throws_ok($$select public.owner_suggest_pick((select token from t where name = 'busy'), 'One more')$$,
  'PT429', null, 'the twenty-first is refused');
reset role;

insert into public.checkins (shop_id, day, install_hash)
select s, (now() at time zone 'America/Los_Angeles')::date, repeat(h, 64)
from (values ('shop-a', 'a'), ('shop-a', 'b'), ('shop-b', 'a'), ('shop-c', 'a'), ('shop-d', 'a')) v (s, h);
set local role anon;
select ok((public.owner_page((select token from t where name = 'a')) -> 'week' -> 'corridor') = 'null'::jsonb
  and (public.owner_page((select token from t where name = 'a')) -> 'week' ->> 'checkins') = '2',
  'with check-ins at 4 shops, the owner sees their own 2 and no corridor figure');
reset role;
insert into public.checkins (shop_id, day, install_hash)
values ('shop-e', (now() at time zone 'America/Los_Angeles')::date, repeat('a', 64));
set local role anon;
select is((public.owner_page((select token from t where name = 'a')) -> 'week' -> 'corridor'),
  '{"shops": 5, "checkins": 6}'::jsonb, 'at 5 shops the corridor total appears');
reset role;

select * from finish();
rollback;
