-- Core schema for the MVP: venues, events, shops, merchants, the audit log and check-ins.
-- docs/decisions/0002-backend.md explains the choices. Never edit the hosted schema by hand.

-- Supabase grants every new table and function in public to anon and authenticated by default.
-- Turn that off for everything this project creates, so a table is private until a migration
-- grants it.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create table public.venues (
  id text primary key,
  name text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180)
);

create table public.events (
  id text primary key,
  -- {"en": "...", "es": "..."}; es is optional, as in the app.
  name jsonb not null check (jsonb_typeof(name -> 'en') = 'string'),
  venue_id text not null references public.venues (id),
  starts_at timestamptz not null,
  is_demo boolean not null default false
);

create table public.shops (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  neighborhood text not null,
  address text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  category text not null,
  interests text[] not null check (cardinality(interests) > 0),
  tags text[] not null default '{}'
    check (tags <@ array['best-in-town', 'novel', 'family-owned']),
  price_level smallint check (price_level between 1 and 4),
  hours jsonb,
  owners_pick jsonb,
  languages_spoken text[] not null default '{}',
  website text check (website ~ '^https?://'),
  photo jsonb,
  -- Internal. Only public_shops reads it, and only to fold it into base_score.
  community_boost numeric(3, 2) not null default 0 check (community_boost between 0 and 1),
  osm_id text unique,
  lacity_account text unique,
  retrieved_on date not null,
  reviewed jsonb,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

-- One row. The seed fills it from rankingConfig in src/domain/ranking.ts.
create table public.ranking_weights (
  id boolean primary key default true check (id),
  quality_tag numeric not null,
  boost_weight numeric not null
);
insert into public.ranking_weights (quality_tag, boost_weight) values (0.5, 0.4);

create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  shop_id text not null references public.shops (id) on delete cascade,
  contact text not null,
  language text not null default 'en' check (language in ('en', 'es')),
  consent_at timestamptz,
  -- sha256 of the private link token, hex. The token itself is never stored.
  link_token_hash text unique check (link_token_hash ~ '^[0-9a-f]{64}$'),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- Every change to a shop: who, what, when and through which channel.
create table public.shop_updates (
  id bigint generated always as identity primary key,
  shop_id text not null references public.shops (id) on delete cascade,
  field text not null,
  old_value jsonb,
  new_value jsonb,
  source text not null check (source in ('web-link', 'team', 'open-data')),
  actor text not null,
  changed_at timestamptz not null default now()
);
create index shop_updates_latest on public.shop_updates (shop_id, field, id desc);

-- No location, no device id: the install hash is made on the phone and rotates every day.
create table public.checkins (
  shop_id text not null references public.shops (id) on delete cascade,
  day date not null,
  install_hash text not null check (install_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  primary key (shop_id, day, install_hash)
);

alter table public.venues enable row level security;
alter table public.events enable row level security;
alter table public.shops enable row level security;
alter table public.ranking_weights enable row level security;
alter table public.merchants enable row level security;
alter table public.shop_updates enable row level security;
alter table public.checkins enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.venues, public.events to anon, authenticated;
create policy "Venues are public" on public.venues for select to anon, authenticated using (true);
create policy "Events are public" on public.events for select to anon, authenticated using (true);

-- The one way the app reads shops. It runs with its owner's rights (the default for a view), so
-- it can read the boost while anon can't read the shops table at all, and it returns only the
-- rounded score. The same formula is baseScore() in src/domain/ranking.ts.
create view public.public_shops as
select
  s.id,
  s.name,
  s.neighborhood,
  s.address,
  s.lat,
  s.lng,
  s.category,
  s.interests,
  s.tags,
  s.price_level,
  s.hours,
  s.owners_pick,
  s.languages_spoken,
  s.website,
  s.photo,
  round(cardinality(s.tags) * w.quality_tag + s.community_boost * w.boost_weight, 1) as base_score,
  s.osm_id,
  s.lacity_account,
  s.retrieved_on,
  s.reviewed
from public.shops s
cross join public.ranking_weights w
where s.published;

revoke all on public.public_shops from anon, authenticated;
grant select on public.public_shops to anon, authenticated;

-- One check-in per install per shop per Los Angeles day. Returns false for a repeat.
create function public.record_checkin(p_shop_id text, p_install_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.shops where id = p_shop_id and published) then
    raise exception 'unknown shop' using errcode = 'P0002';
  end if;
  insert into public.checkins (shop_id, day, install_hash)
  values (p_shop_id, (now() at time zone 'America/Los_Angeles')::date, p_install_hash)
  on conflict do nothing;
  return found;
end;
$$;

-- The open-data import, run by the seed script with the service key. A new shop is inserted and
-- published (only reviewed rows reach the import). For an existing shop, a field changes only if
-- nobody has edited it: its latest shop_updates entry is from the import, or it has none.
-- Returns 'inserted', 'updated' or 'unchanged'.
create function public.import_shop(p_record jsonb, p_actor text default 'open-data-import')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  incoming jsonb;
  current_row public.shops;
  merged jsonb;
  col text;
  changed boolean := false;
  fields constant text[] := array[
    'name', 'neighborhood', 'address', 'lat', 'lng', 'category', 'interests', 'tags',
    'price_level', 'hours', 'owners_pick', 'languages_spoken', 'website', 'photo',
    'community_boost', 'osm_id', 'lacity_account', 'retrieved_on', 'reviewed'
  ];
begin
  incoming := to_jsonb(jsonb_populate_record(null::public.shops, jsonb_build_object(
    'id', p_record -> 'id',
    'name', p_record -> 'name',
    'neighborhood', p_record -> 'neighborhood',
    'address', p_record -> 'address',
    'lat', p_record -> 'location' -> 'lat',
    'lng', p_record -> 'location' -> 'lng',
    'category', p_record -> 'category',
    'interests', p_record -> 'interests',
    'tags', p_record -> 'tags',
    'price_level', p_record -> 'priceLevel',
    'hours', p_record -> 'hours',
    'owners_pick', p_record -> 'ownersPick',
    'languages_spoken', p_record -> 'languagesSpoken',
    'website', p_record -> 'website',
    'photo', p_record -> 'photo',
    'community_boost', p_record -> 'communityBoost',
    'osm_id', p_record -> 'source' -> 'osmId',
    'lacity_account', p_record -> 'source' -> 'lacityAccount',
    'retrieved_on', p_record -> 'source' -> 'retrievedOn',
    'reviewed', p_record -> 'reviewed'
  )));

  select * into current_row from public.shops where id = incoming ->> 'id' for update;

  if not found then
    insert into public.shops
    select (jsonb_populate_record(null::public.shops,
      incoming || jsonb_build_object('published', true, 'updated_at', now()))).*;
    insert into public.shop_updates (shop_id, field, new_value, source, actor)
    values (incoming ->> 'id', 'created', p_record, 'open-data', p_actor);
    return 'inserted';
  end if;

  merged := to_jsonb(current_row);
  foreach col in array fields loop
    if merged -> col is distinct from incoming -> col and coalesce((
      select u.source = 'open-data'
      from public.shop_updates u
      where u.shop_id = current_row.id and u.field = col
      order by u.id desc
      limit 1
    ), true) then
      insert into public.shop_updates (shop_id, field, old_value, new_value, source, actor)
      values (current_row.id, col, merged -> col, incoming -> col, 'open-data', p_actor);
      merged := jsonb_set(merged, array[col], incoming -> col);
      changed := true;
    end if;
  end loop;

  if not changed then
    return 'unchanged';
  end if;

  merged := jsonb_set(merged, '{updated_at}', to_jsonb(now()));
  update public.shops s set
    (name, neighborhood, address, lat, lng, category, interests, tags, price_level, hours,
     owners_pick, languages_spoken, website, photo, community_boost, osm_id, lacity_account,
     retrieved_on, reviewed, updated_at)
    = (r.name, r.neighborhood, r.address, r.lat, r.lng, r.category, r.interests, r.tags,
       r.price_level, r.hours, r.owners_pick, r.languages_spoken, r.website, r.photo,
       r.community_boost, r.osm_id, r.lacity_account, r.retrieved_on, r.reviewed, r.updated_at)
  from jsonb_populate_record(null::public.shops, merged) r
  where s.id = current_row.id;
  return 'updated';
end;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.record_checkin(text, text) to anon, authenticated;
grant execute on function public.import_shop(jsonb, text) to service_role;
