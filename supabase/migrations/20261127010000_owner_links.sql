-- Owner updates through a private web link (P12). docs/MERCHANTS.md has the team's steps.
--
-- An owner's link carries a random token. Only its sha256 is stored (merchants.link_token_hash).
-- Every owner function takes the token, hashes it, and finds a merchant whose consent is recorded
-- and whose link isn't revoked. A wrong or revoked token reads and changes nothing, and a token
-- only ever reaches its own shop. Hours apply at once; an owner's pick and photos wait in
-- pending_changes until the team approves them in the dashboard.

-- One-day changes to the hours: {"date": "2026-11-27", "periods": [...]} for that Los Angeles
-- date. An empty periods list means closed that day. public_shops applies it on that date only.
alter table public.shops add column special_day jsonb
  check (special_day is null or (
    jsonb_typeof(special_day -> 'date') = 'string' and jsonb_typeof(special_day -> 'periods') = 'array'
  ));

-- What owners have sent that the team must approve before it shows in the app.
create table public.pending_changes (
  id bigint generated always as identity primary key,
  shop_id text not null references public.shops (id) on delete cascade,
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  field text not null check (field in ('owners_pick', 'photo')),
  -- owners_pick: {"en": "...", "es": "..."} with the owner's text under their language; the team
  -- adds the other language before approving. photo: {"path": "<hash>/<uuid>.jpg"}.
  value jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by text
);
create index pending_changes_open on public.pending_changes (status, created_at);
alter table public.pending_changes enable row level security;
revoke all on public.pending_changes from anon, authenticated;

-- Helpers the API can't reach: Supabase exposes only the public schema, and the only one anon may
-- run is the photo-folder check that the storage policy needs.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.merchant_for_token(p_token text)
returns public.merchants
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  found_merchant public.merchants;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{32,64}$' then
    raise exception 'invalid_link' using errcode = 'PT404';
  end if;
  select m.* into found_merchant
  from public.merchants m
  where m.link_token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and m.revoked_at is null
    and m.consent_at is not null;
  if not found then
    raise exception 'invalid_link' using errcode = 'PT404';
  end if;
  return found_merchant;
end;
$$;

-- At most 20 owner changes an hour per link, counting live edits and changes sent for review.
create function private.check_owner_rate(p_merchant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) from public.shop_updates u
    where u.actor = 'merchant:' || p_merchant_id and u.changed_at > now() - interval '1 hour'
  ) + (
    select count(*) from public.pending_changes c
    where c.merchant_id = p_merchant_id and c.created_at > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'too_many_changes' using errcode = 'PT429';
  end if;
end;
$$;

-- Weekly hours in the app's shape: keys "0" (Sunday) to "6", each a list of up to 3 periods in
-- minutes after midnight, with close after open, at most 24 hours long, ending by 48:00.
create function private.valid_periods(p_periods jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  p jsonb;
  open_at numeric;
  close_at numeric;
begin
  if p_periods is null or jsonb_typeof(p_periods) <> 'array' or jsonb_array_length(p_periods) > 3 then
    return false;
  end if;
  for p in select * from jsonb_array_elements(p_periods) loop
    if jsonb_typeof(p) <> 'object'
      or (select count(*) from jsonb_object_keys(p)) <> 2
      or jsonb_typeof(p -> 'open') is distinct from 'number'
      or jsonb_typeof(p -> 'close') is distinct from 'number' then
      return false;
    end if;
    open_at := (p ->> 'open')::numeric;
    close_at := (p ->> 'close')::numeric;
    if open_at <> trunc(open_at) or close_at <> trunc(close_at)
      or open_at not between 0 and 1440 or close_at <= open_at
      or close_at - open_at > 1440 or close_at > 2880 then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

create function private.valid_week(p_hours jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  day_key text;
begin
  if p_hours is null or jsonb_typeof(p_hours) <> 'object'
    or (select array_agg(k order by k) from jsonb_object_keys(p_hours) k)
      <> array['0', '1', '2', '3', '4', '5', '6'] then
    return false;
  end if;
  foreach day_key in array array['0', '1', '2', '3', '4', '5', '6'] loop
    if not private.valid_periods(p_hours -> day_key) then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

create function private.la_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Los_Angeles')::date
$$;

-- What the owner page shows: the owner's shop, what's waiting for review, this week's numbers.
-- "added" stays null until the app counts plan additions (P13). The corridor figure appears only
-- when 5 or more shops had check-ins this week, so no single other shop can be worked out.
create function public.owner_page(p_token text)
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
      'added', null,
      'corridor', case when corridor_shops >= 5
        then jsonb_build_object('shops', corridor_shops, 'checkins', corridor_checkins)
      end
    )
  );
end;
$$;

-- Live change: the usual weekly hours.
create function public.owner_set_hours(p_token text, p_hours jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.merchants := private.merchant_for_token(p_token);
  old_hours jsonb;
begin
  if not private.valid_week(p_hours) then
    raise exception 'invalid_hours' using errcode = 'PT400';
  end if;
  perform private.check_owner_rate(m.id);
  select hours into old_hours from public.shops where id = m.shop_id for update;
  if old_hours is not distinct from p_hours then
    return;
  end if;
  update public.shops set hours = p_hours, updated_at = now() where id = m.shop_id;
  insert into public.shop_updates (shop_id, field, old_value, new_value, source, actor)
  values (m.shop_id, 'hours', old_hours, p_hours, 'web-link', 'merchant:' || m.id);
end;
$$;

-- Live change: today only. null goes back to the usual hours, [] is closed today, and a list of
-- periods is today's hours. It needs usual hours first, so a shop with none never looks closed
-- all week in the app.
create function public.owner_set_today(p_token text, p_periods jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.merchants := private.merchant_for_token(p_token);
  current_row public.shops;
  next_value jsonb;
begin
  if p_periods is not null and jsonb_typeof(p_periods) <> 'null' and not private.valid_periods(p_periods) then
    raise exception 'invalid_hours' using errcode = 'PT400';
  end if;
  select * into current_row from public.shops where id = m.shop_id for update;
  if current_row.hours is null then
    raise exception 'hours_first' using errcode = 'PT409';
  end if;
  perform private.check_owner_rate(m.id);
  next_value := case
    when p_periods is null or jsonb_typeof(p_periods) = 'null' then null
    else jsonb_build_object('date', private.la_today(), 'periods', p_periods)
  end;
  if current_row.special_day is not distinct from next_value then
    return;
  end if;
  update public.shops set special_day = next_value, updated_at = now() where id = m.shop_id;
  insert into public.shop_updates (shop_id, field, old_value, new_value, source, actor)
  values (m.shop_id, 'special_day', current_row.special_day, next_value, 'web-link', 'merchant:' || m.id);
end;
$$;

-- For review: the owner's pick, in the owner's language.
create function public.owner_suggest_pick(p_token text, p_text text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.merchants := private.merchant_for_token(p_token);
  cleaned text := btrim(coalesce(p_text, ''));
begin
  if char_length(cleaned) not between 1 and 280 then
    raise exception 'invalid_pick' using errcode = 'PT400';
  end if;
  perform private.check_owner_rate(m.id);
  insert into public.pending_changes (shop_id, merchant_id, field, value)
  values (m.shop_id, m.id, 'owners_pick', jsonb_build_object(m.language, cleaned));
end;
$$;

-- For review: a photo the page already uploaded to the owner-photos bucket, under this link's
-- folder (the token's hash, which only the page that holds the token can work out).
create function public.owner_add_photo(p_token text, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.merchants := private.merchant_for_token(p_token);
begin
  if p_path is null or p_path !~ ('^' || m.link_token_hash || '/[0-9a-f-]{36}\.jpg$') then
    raise exception 'invalid_photo' using errcode = 'PT400';
  end if;
  perform private.check_owner_rate(m.id);
  insert into public.pending_changes (shop_id, merchant_id, field, value)
  values (m.shop_id, m.id, 'photo', jsonb_build_object('path', p_path));
end;
$$;

-- The team approves or rejects in the dashboard's Table Editor by setting status. Approving
-- publishes the change to the shop and logs it as a team change.
create function private.apply_pending_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  shop_name text;
  old_value jsonb;
  next_value jsonb;
begin
  if old.status <> 'pending' then
    raise exception 'this change was already decided';
  end if;
  if new.status = 'pending' then
    return new;
  end if;
  new.decided_at := now();
  new.decided_by := coalesce(nullif(new.decided_by, ''), 'team');
  if new.status = 'rejected' then
    return new;
  end if;

  select name into shop_name from public.shops where id = new.shop_id;
  if new.field = 'owners_pick' then
    if jsonb_typeof(new.value -> 'en') is distinct from 'string' or btrim(new.value ->> 'en') = ''
      or (new.value ? 'es' and jsonb_typeof(new.value -> 'es') is distinct from 'string') then
      raise exception 'Add the English text under "en" before approving (and "es" if there is Spanish).';
    end if;
    next_value := jsonb_strip_nulls(jsonb_build_object('en', new.value -> 'en', 'es', new.value -> 'es'));
    select owners_pick into old_value from public.shops where id = new.shop_id;
    update public.shops set owners_pick = next_value, updated_at = now() where id = new.shop_id;
  else
    next_value := jsonb_build_object(
      'asset', 'storage:owner-photos/' || (new.value ->> 'path'),
      'credit', shop_name,
      'permission', 'owner-provided'
    );
    select photo into old_value from public.shops where id = new.shop_id;
    update public.shops set photo = next_value, updated_at = now() where id = new.shop_id;
  end if;
  insert into public.shop_updates (shop_id, field, old_value, new_value, source, actor)
  values (new.shop_id, case new.field when 'owners_pick' then 'owners_pick' else 'photo' end,
          old_value, next_value, 'team', new.decided_by);
  return new;
end;
$$;

create trigger pending_change_decided
before update of status on public.pending_changes
for each row when (old.status is distinct from new.status)
execute function private.apply_pending_change();

-- The shops view, now with a one-day change applied to that day's hours. Same columns as before.
create or replace view public.public_shops as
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
  case
    when s.hours is not null and s.special_day ->> 'date' = to_char(today.d, 'YYYY-MM-DD')
      then jsonb_set(s.hours, array[extract(dow from today.d)::int::text], s.special_day -> 'periods')
    else s.hours
  end as hours,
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
cross join lateral (select (now() at time zone 'America/Los_Angeles')::date as d) today
where s.published;

-- Photos: a public bucket, 1 MB JPEGs only (the page resizes before upload). Anon may only add
-- files under a live link's folder; nothing is listed, changed or deleted through the API.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('owner-photos', 'owner-photos', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

create function private.can_upload_owner_photo(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_name ~ '^[0-9a-f]{64}/[0-9a-f-]{36}\.jpg$'
    and exists (
      select 1 from public.merchants m
      where m.link_token_hash = split_part(p_name, '/', 1)
        and m.revoked_at is null and m.consent_at is not null
    )
$$;
grant usage on schema private to anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.can_upload_owner_photo(text) to anon, authenticated;

create policy "Owners add photos under their link's folder"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'owner-photos' and private.can_upload_owner_photo(name));

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.record_checkin(text, text) to anon, authenticated;
grant execute on function public.import_shop(jsonb, text) to service_role;
grant execute on function
  public.owner_page(text),
  public.owner_set_hours(text, jsonb),
  public.owner_set_today(text, jsonb),
  public.owner_suggest_pick(text, text),
  public.owner_add_photo(text, text)
to anon, authenticated;
