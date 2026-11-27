-- Photo uploads: anon may add a JPEG only under a live link's folder, and can't list or remove
-- anything. A rejected change publishes nothing.
begin;
set local search_path = public, extensions;
select plan(7);

insert into public.shops (id, name, neighborhood, address, lat, lng, category, interests, retrieved_on, published)
values ('shop-p', 'Fixture Photo Shop', 'Test', '1 Test St', 33.96, -118.34, 'records', '{records}', '2026-11-26', true);
insert into public.merchants (shop_id, contact, consent_at, link_token_hash, revoked_at)
values ('shop-p', 'owner@example.test', now(), repeat('1', 64), null),
       ('shop-p', 'owner@example.test', now(), repeat('2', 64), now());

select is((select file_size_limit from storage.buckets where id = 'owner-photos'), 1048576::bigint,
  'the photo bucket takes files up to 1 MB');

set local role anon;
select lives_ok($$insert into storage.objects (bucket_id, name)
  values ('owner-photos', repeat('1', 64) || '/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg')$$,
  'a live link can add a photo under its folder');
select throws_ok($$insert into storage.objects (bucket_id, name)
  values ('owner-photos', repeat('3', 64) || '/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg')$$,
  '42501', null, 'an unknown folder is refused');
select throws_ok($$insert into storage.objects (bucket_id, name)
  values ('owner-photos', repeat('2', 64) || '/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg')$$,
  '42501', null, 'a revoked link''s folder is refused');
select throws_ok($$insert into storage.objects (bucket_id, name)
  values ('owner-photos', repeat('1', 64) || '/../other.jpg')$$,
  '42501', null, 'a path outside the folder pattern is refused');
select is_empty('select name from storage.objects', 'anon cannot list uploaded photos');
reset role;

insert into public.pending_changes (shop_id, merchant_id, field, value)
select 'shop-p', id, 'owners_pick', '{"en": "Not this one"}' from public.merchants where link_token_hash = repeat('1', 64);
update public.pending_changes set status = 'rejected' where shop_id = 'shop-p';
select is((select owners_pick from public.shops where id = 'shop-p'), null, 'a rejected pick is never published');

select * from finish();
rollback;
