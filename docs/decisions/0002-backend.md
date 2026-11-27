# 0002 Supabase on the free plan, behind the existing repositories

Accepted for the MVP.

## Decision

Move shops, events and venues from bundled JSON to one Supabase project on the Free plan. Screens don't change: the app keeps the `Repository` interfaces in `src/data/repository.ts`, and a Supabase implementation replaces the JSON one when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set. Without them, the app runs on the bundled JSON exactly as the POC did.

- **Schema in migrations only.** Every table, view, policy and function is a file in `supabase/migrations`, applied with the Supabase CLI (`supabase db reset` locally, `supabase db push` to the hosted project). Nobody edits the hosted schema in the dashboard.
- **The boost never reaches the client.** `shops.community_boost` stays in the base table, which anon can't read. Anon reads `public_shops`, a view that exposes `base_score` (quality tags and the boost combined and rounded to one decimal) and not the boost. The ranking weights live in a `ranking_weights` table that the seed script fills from `rankingConfig`, so the app and the view use one set of numbers. The bundled fallback (`src/data/shops.json`) has the same public shape; the full records, boost included, live in `supabase/seed/shops.json`.
- **Row-level security on every table.** Anon may read only published shops, events and venues, through the public views. Anon has no access to `merchants`, `shop_updates`, `checkins` or `ranking_weights`. A check-in goes only through the `record_checkin` function, which accepts one check-in per install per shop per day.
- **No client library.** The app talks to PostgREST over `fetch` (one `GET` per table and one `POST` for the check-in RPC). `@supabase/supabase-js` would add polyfills and weight for three calls.
- **Offline first launch.** Each successful read is cached with AsyncStorage (included in Expo Go). If the network fails, the app uses the cache, and before any cache exists it uses the bundled JSON.
- **Edits win over imports.** Rerunning the open-data import updates only fields that no owner or team member has changed. `shop_updates` records every change with its source (`web-link`, `team` or `open-data`), and the seed skips a field whose latest change isn't from `open-data`.

## Free plan limits that matter

Read from supabase.com/pricing and the project-pausing guide on 2026-11-27:

| Limit           | Free plan                                                        | What it means for us                                                                                                                                                                                                                   |
| --------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database size   | 500 MB                                                           | The corridor (40 shops, a few events, a season of check-ins) is far below this.                                                                                                                                                        |
| File storage    | 1 GB, 50 MB per upload                                           | Owner photos (P12) must be resized in the browser before upload.                                                                                                                                                                       |
| Egress          | 5 GB a month                                                     | Each launch downloads a few kilobytes of shop data.                                                                                                                                                                                    |
| Active projects | 2                                                                | One project for the pilot; local development uses the CLI, not a second hosted project.                                                                                                                                                |
| Pausing         | Paused after about 7 days of low activity; restorable for a year | **Before the pilot, open the dashboard and confirm the project is active.** A paused project returns errors, and the app falls back to cached or bundled data. Resume it from the dashboard (organization, project, "Resume project"). |

## Alternatives considered

- **Firebase:** a free plan exists, but security rules don't give us a view that hides one column, and the data is relational (shops, updates, check-ins).
- **Keep JSON and ship updates with EAS Update:** no owner edits or check-ins without a server.
- **supabase-js:** works in Expo Go, but needs a URL polyfill and is far larger than the three requests we make.

## Consequences

- The team needs a Supabase account and one Free project for the hosted steps. The Supabase CLI needs Docker; `npm run db:test` runs the same migrations and pgTAP tests on a plain local Postgres for machines without it.
- `public_shops` is a view with its owner's rights (the Postgres default), which Supabase's security advisor flags. That is deliberate: it is how anon reads the score without reading the boost. The pgTAP tests prove anon can't read the boost by any column, table or function.
- Supabase grants new tables and functions in `public` to anon by default. The first migration turns that default off, so every later migration has to grant access explicitly.
- Events and venues are read from their tables (with a select-all policy), not through views: every row in them is public.
- `communityBoost` is now read only by the data pipeline (`scripts/data`), the seed and the database. `src/domain/ranking.ts` reads `baseScore`. AGENTS.md still says "only src/domain/ranking.ts may read it" and should be updated to match.
