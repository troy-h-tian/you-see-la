-- The boost can't reach the app by any path: no readable column holds it, and none of the
-- functions anon may call returns it.
begin;
set local search_path = public, extensions;
select plan(6);

select is_empty($$
  select c.relname || '.' || a.attname
  from pg_attribute a
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname not in ('pg_catalog', 'information_schema')
    and c.relkind in ('r', 'v', 'm', 'f', 'p')
    and a.attnum > 0 and not a.attisdropped
    and a.attname ilike '%boost%'
    and (has_column_privilege('anon', c.oid, a.attnum, 'select')
      or has_column_privilege('authenticated', c.oid, a.attnum, 'select'))
$$, 'no column holding the boost is readable by anon or a signed-in user');

select hasnt_column('public', 'public_shops', 'community_boost', 'public_shops has no boost column');

select is(array(
  select p.proname::text
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
  order by 1
), array['owner_add_photo', 'owner_page', 'owner_set_hours', 'owner_set_today', 'owner_suggest_pick', 'record_checkin', 'record_event'],
  'anon can call the check-in and the owner-link functions, and nothing else');

select is(array(
  select p.proname::text
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute')
  order by 1
), array['owner_add_photo', 'owner_page', 'owner_set_hours', 'owner_set_today', 'owner_suggest_pick', 'record_checkin', 'record_event'],
  'so can a signed-in user, and nothing else');

select is(array(
  select n.nspname || '.' || p.proname
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'private' and has_function_privilege('anon', p.oid, 'execute')
  order by 1
), array['private.can_upload_owner_photo'], 'of the private helpers, anon can run only the photo-folder check');

select is_empty($$
  select c.relname
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
$$, 'every table has row-level security on');

select * from finish();
rollback;
