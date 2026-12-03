# Shop data: sources, pipeline and team guide

Every shop in the app comes from open data. Nobody types in a shop, an owner, a quote, hours, a price or a review. A field with no source stays empty (null in the app). The team's one manual step is reviewing `data/candidates.csv`.

## Status

The first live download ran on 2026-11-28 (`data/raw/osm-2026-11-28.json`, `data/raw/lacity-2026-11-28.csv`), and `src/data/shops.json` holds the rows the team kept when reviewing `data/candidates.csv`. The builder, the importer and the checks are also tested offline against the hand-made samples in `src/data/__fixtures__/raw/`.

## Sources

| Source                                                                                             | What we take                                                                                                                                                      | License                                                                                  | Access                                                  |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| OpenStreetMap, through the Overpass API (`overpass-api.de`)                                        | Named nodes, ways and relations in the corridor with `shop=*`, `amenity` in restaurant, cafe, fast_food, bar, ice_cream or bakery, `craft=*` or `tourism=gallery` | ODbL 1.0. The app must show "© OpenStreetMap contributors" wherever shop details appear. | Free, no key                                            |
| LA City Office of Finance, "Listing of Active Businesses" (`data.lacity.org`, dataset `6rrh-rzua`) | Account number, business and DBA names, street address, location start date, coordinates                                                                          | CC0 (public domain)                                                                      | Free Socrata API, no key, filtered by ZIP on the server |

Google Maps, Google Places and Yelp are off-limits: no API, no scraping, no copying.

### Terms we follow

Rechecked on the live pages on 2026-11-28, before the first real run.

- Overpass ([wiki.openstreetmap.org/wiki/Overpass_API](https://wiki.openstreetmap.org/wiki/Overpass_API)): the main `overpass-api.de` instance allows no more than 10,000 queries and 1 GB a day, says regular use should stay under 100 queries and 10 MB a day, asks for a User-Agent or Referer that identifies the app, and asks clients to wait 30 seconds after a 429 or 406. We make one small query per run, with a descriptive User-Agent (`scripts/data/config.ts`) and a server-side timeout. The app never calls Overpass, and neither do the tests.
- Socrata ([dev.socrata.com/docs/app-tokens.html](https://dev.socrata.com/docs/app-tokens.html)): requests without an app token share a per-IP pool with a lower throttling limit and get a 429 when throttled. Free, no token needed for one request per run.
- LA City "Listing of Active Businesses" (`6rrh-rzua`): the dataset metadata (`data.lacity.org/api/views/6rrh-rzua.json`) lists Creative Commons 1.0 Universal, a public domain dedication (CC0).
- OpenStreetMap ([openstreetmap.org/copyright](https://www.openstreetmap.org/copyright)): ODbL, credited to the OpenStreetMap Foundation. Reusers must display the attribution notice and make clear the data is under the ODbL. We show "© OpenStreetMap contributors", linked to https://www.openstreetmap.org/copyright where a link fits.

## The corridor

Bounding box, in `scripts/data/config.ts` as `CORRIDOR_BBOX`:

| Edge  | Value    | Why                                                                                  |
| ----- | -------- | ------------------------------------------------------------------------------------ |
| South | 33.94    | Below Westchester/Veterans station and SoFi Stadium (33.9535), with a walking buffer |
| North | 34.03    | Above Expo/Crenshaw station (about 34.022)                                           |
| West  | -118.385 | West of Westchester/Veterans and the La Brea and La Cienega stretches                |
| East  | -118.32  | East of Crenshaw Boulevard, Leimert Park and the Kia Forum (-118.342)                |

It covers the K Line from Expo/Crenshaw to Westchester/Veterans, plus Leimert Park, Hyde Park, Inglewood, SoFi Stadium and the Kia Forum.

LA City ZIP codes (`LACITY_ZIPS`): 90008, 90016, 90018, 90043, 90045, 90047, 90062. Inglewood (90301 to 90305) is its own city, so it never appears in the LA City data. Inglewood shops come from OpenStreetMap alone.

## Rerun the pipeline

Run these on a normal connection, from the repo root.

1. `npm run data:fetch` downloads `data/raw/osm-<date>.json` and `data/raw/lacity-<date>.csv` and prints counts.
2. `npm run data:candidates` turns the newest raw files into `data/candidates.csv` and prints a summary: fetched per source, matched across sources, dropped per reason, kept, and kept with hours. It never touches the network, and the same input always gives a byte-identical file.
3. Review `data/candidates.csv` (see below).
4. `npm run data:import` (or `npm run data:import -- path/to/other.csv`) writes the full records, boost included, to `supabase/seed/shops.json`, and the public shape the app bundles (with `baseScore` in place of the boost) to `src/data/shops.json`, from the rows with `keep` = `y`. Any bad row stops the import, the error names the row, the field and the problem, and nothing is written.
5. `npm run data:check` validates everything in `src/data`. It also runs inside `npm run check`.

Then `npm run db:seed` loads the records into the database (see "The database" below).

Commit the raw files, `data/candidates.csv`, `supabase/seed/shops.json`, `supabase/seed.sql` and `src/data/shops.json` together, so anyone can see where each shop came from.

## How a candidate is kept or dropped

The builder (`scripts/data/lib/candidates.ts`) drops a row for the first reason that applies, in this order. The reason goes in `drop_reason`.

| Reason                 | Rule                                                                            |
| ---------------------- | ------------------------------------------------------------------------------- |
| `outside-corridor`     | No coordinates, or outside the bounding box                                     |
| `no-name`              | No `name` tag                                                                   |
| `chain-brand-tag`      | Has a `brand`, `brand:wikidata` or `operator:wikidata` tag                      |
| `chain-denylist`       | The normalized name is on `data/chains.txt`                                     |
| `chain-multi-location` | The normalized name appears at 3 or more distinct addresses in the LA City data |
| `no-matching-interest` | No tag maps to an interest (the table is `scripts/data/lib/categories.ts`)      |
| `no-address`           | Neither OpenStreetMap nor a matched LA City record has a street address         |
| `not-selected`         | Passed every filter, but the 40-shop limit was reached                          |

Normalizing a name lowercases it, strips accents, turns "&" into "and", drops punctuation and drops "the", "inc", "llc", "ltd", "co", "corp", "corporation" and "company".

If fewer than 15 rows pass, the builder raises the multi-location threshold from 3 to 5 addresses (the safest filter to loosen, because brand tags and the denylist still apply) and prints that it did. It keeps the looser result only if more rows pass.

From the rows that pass, it keeps up to 40, spread across six north-south bands of the corridor, taking rows with parsed hours first in each band, then by id. Kept rows are listed first in the CSV, sorted by id.

### Matching OpenStreetMap to LA City

An OpenStreetMap row links to an LA City record when a business or DBA name normalizes to the same text and the two points are under 75 m apart. The nearest record wins. A link fills `lacity_account` and `since` (the location start date). "Since 1987" goes in `notes` only. It never becomes a quality tag on its own.

### Fields

| Column             | Source                                                                                                                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hours`            | OSM `opening_hours`, parsed with the `opening_hours` package and rewritten in the team format. Anything it can't parse is left empty, with the original in `raw_hours` and a note.        |
| `tags`             | Always empty from the builder. Quality tags (best-in-town, novel, family-owned) need a source record that supports them, so only a reviewer adds them.                                    |
| `price_level`      | Always empty. OpenStreetMap has no price tag we can map reliably, so we don't map one.                                                                                                    |
| `languages`        | Only OSM `language:xx=yes` or `main` tags                                                                                                                                                 |
| `website`, `phone` | OSM `website` / `contact:website` and `phone` / `contact:phone`. The importer keeps `website` (http or https only) for the shop card's "Hours not listed" link; `phone` stays in the CSV. |
| `neighborhood`     | The nearest of ten reference points in `scripts/data/config.ts`                                                                                                                           |
| `boost`            | The community boost rubric below                                                                                                                                                          |

The owner's pick and the photo are never filled by the pipeline.

### Community boost rubric

An internal ranking nudge from 0 to 1. The app never sees it: the database's `public_shops` view and the importer fold it into `baseScore` (quality tags and boost, rounded to one decimal), which is what `src/domain/ranking.ts` reads. `npm run check:hidden` fails if the boost appears anywhere in `app/` or `src/` outside tests. It uses only fields the pipeline has, never guesses about a shop's finances.

- +0.4 if there's no website on record
- +0.4 if the address is not on a main commercial strip (Crenshaw, La Brea, Manchester, Century, Slauson, Jefferson, Martin Luther King Jr, Florence, La Cienega)
- +0.2 if OpenStreetMap lists no hours

Every shop that gets this far has already passed the chain filters. A row with no address can't be scored for the second point, so it gets nothing for it.

## Overriding a decision

Anyone can change the result by editing `data/candidates.csv` and rerunning `npm run data:import`:

- set `keep` to `y` or `n`
- fix `hours`, in the format `Mon-Fri 11:00-19:00; Sat 10:00-22:00; Sun closed`, with past midnight written as `Fri 18:00-01:00`
- add `tags` (separated by `|`) only when a source record supports them, and say which in `notes`
- add `price_level` (1 to 4) only from a source you can name in `notes`

Rerunning `data:candidates` rebuilds the CSV from the raw files and drops hand edits, so keep a copy and rerun `data:import` with it (`npm run data:import -- data/candidates-reviewed.csv`).

## Chain denylist

`data/chains.txt` lists obvious national and regional chains, one per line: fast food (McDonald's, Burger King, Jack in the Box, Taco Bell, Wendy's, In-N-Out Burger, El Pollo Loco, Chipotle, Subway, Popeyes, KFC, Wingstop and others), coffee (Starbucks, Dunkin', The Coffee Bean & Tea Leaf), pharmacies and big-box stores (CVS, Walgreens, Rite Aid, Target, Walmart, Ross, Marshalls, T.J. Maxx), and grocery chains (Ralphs, Vons, Food 4 Less, Smart & Final, Superior Grocers). Add a line to drop another one.

## Photos

A shop photo is allowed only when the owner provided it or the team took it with the owner's consent, and its credit is recorded. Never AI-generated images and never photos copied from Google, Yelp or any other site. Put the file in `assets/shops/`, set `photo` in `shops.json` with `asset`, `credit` and `permission` (`owner-provided` or `team-taken-with-consent`), and `data:check` confirms the file exists. A shop with no photo shows the neutral placeholder.

## Interests, venues and events

- `src/data/interests.json`: 16 interests in three groups, food, shopping and experiences, chosen to match what the corridor's OpenStreetMap tags can support. Each has English and Spanish names and a Feather icon name.
- `src/data/venues.json`: SoFi Stadium and the Kia Forum. Checked against their OpenStreetMap ways on 2026-11-28 (SoFi Stadium 22 m from the way's center, Kia Forum 11 m). The K Line stations in `src/location/areas.ts` use their OpenStreetMap station nodes, checked the same day.
- `src/data/events.json`: eight demo events at SoFi Stadium (called "2028 Stadium" during the Games). The Opening Ceremony on July 14, 2028 at 17:00, and seven swimming sessions: SWM01 (heats, July 22, 9:30), SWM02 (finals, July 22, 18:00), SWM04 (July 23, 18:00), SWM06 (July 24, 18:00), SWM10 (July 26, 18:00), SWM16 (July 29, 18:00) and SWM17 (July 30, 15:00). SWM02 was checked on 2026-11-28 and the rest on 2026-12-02 against the official LA28 competition schedule (la28.org, by event, uploaded 12 November 2025, and by session, version 4.0). The demo walk uses SWM02.

## What `npm run data:check` checks

Errors fail the check: schema problems, a record in `supabase/seed/shops.json` that is invalid or doesn't match its public shop in `src/data/shops.json`, duplicate ids, unknown interests, events pointing at unknown venues, coordinates outside the corridor, listed photos missing on disk, shops with no OSM or LA City source, and any shop named "Fixture…". Warnings only print: shops with no hours, missing Spanish text, and fewer than 15 shops.

## The database

From the MVP on, the app reads shops, events and venues from Supabase when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set (see `.env.example` and `docs/decisions/0002-backend.md`). Without them it uses the bundled JSON. With them, it caches each good response on the phone and falls back to that cache, then to the bundled JSON, when the network fails.

- **Schema:** `supabase/migrations`. Never change the hosted schema in the dashboard.
- **Seeding:** `npm run db:seed` writes `supabase/seed.sql` (venues, events, the ranking weights from `rankingConfig`, and one `import_shop` call per record), then loads the same data into the hosted project if `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set in your shell. Without them it says so and stops after the local file.
- **Edits win over imports:** every change to a shop goes in `shop_updates` with its source (`web-link` for an owner, `team`, or `open-data`). `import_shop` changes a field only when its latest change came from the import or it has none, so rerunning the pipeline never overwrites an owner's or the team's edit. It never republishes a shop the team hid.
- **Hiding a shop:** set `published` to false (with a `team` row in `shop_updates`). The app stops seeing it on the next launch.
- **Tests:** `npm run db:test` applies the migrations to a throwaway local Postgres, runs the pgTAP tests in `supabase/tests/database`, loads `supabase/seed.sql`, and checks that the shops anon reads from the database equal the bundled fixture shops. It needs Postgres 15 or later and pgTAP, not Docker. With Docker and the Supabase CLI, `supabase test db` runs the same pgTAP files. CI runs `npm run db:test` on every pull request.

### Before the pilot

Free Supabase projects pause after about a week with little activity. Open the dashboard and check the project is active before the pilot and before every demo that uses it. A paused project makes the app fall back to cached or bundled data; resume it from the project's page in the dashboard.

## Test samples

`src/data/__fixtures__/` holds obviously fake data for tests only: six "Fixture…" shops, one venue, two demo events, and a small hand-made OpenStreetMap response and LA City CSV under `raw/`. None of it is real, and `data:check` fails if a fixture shop ever reaches `src/data/shops.json`.
