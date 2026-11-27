# Pilot runbook

One corridor and one real event: visitors walking Crenshaw and the K Line to SoFi Stadium or the Kia Forum, with 25 to 40 shops from the open-data import, ideally claimed by their owners (docs/MERCHANTS.md). Everything here is free. This file says how we get the app onto visitors' phones, what we measure and what counts as success, and what the team does the week before, on the day and after.

## What we measure

The app sends anonymous counts to our own Supabase project (docs/PRIVACY.md lists exactly what). They land in `public.app_events`; check-ins stay in `public.checkins`. Views in the `pilot` schema add them up. The API doesn't expose that schema and the app's key can't read it, so open them in the dashboard's SQL editor, for example `select * from pilot.daily order by day;`.

A "visitor" is one phone on one day, because the install hash changes every day by design. Someone who uses the app on two days counts twice. We accept that so no two days can be linked.

| Metric                                        | Where                                                                  | Target                                                | Why this target                                                                                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Share of visitors who add at least one stop   | `pilot.daily.add_share_pct`, `pilot.totals.add_share_pct`              | 30% of visitor-days                                   | Adding a stop is the one thing the app is for. Below a third, the suggestions aren't convincing people.                                        |
| Check-ins per added stop                      | `pilot.daily.checkins_per_added_stop`                                  | 0.25                                                  | Tapping "I went" is optional and needs the visitor at the door, so many real visits won't be tapped. One in four shows plans turn into visits. |
| Owners still updating two weeks after joining | `pilot.owners.still_updating_pct` (per owner: `pilot.owner_retention`) | 50% of owners two weeks in                            | The link only helps if owners keep their hours current. Half still using it after the novelty is a fair bar for a no-app, no-account tool.     |
| Shops onboarded                               | `pilot.owners.onboarded`                                               | 15 of the pilot shops                                 | About half of 25 to 40 shops is what two or three weekends of visits can reach.                                                                |
| Owner-page numbers (the P12 page)             | `pilot.shop_week`: `added` and `checkins` per shop, this week          | 10 shops with at least one check-in in the event week | That is also more than the 5 shops the owner page needs before it shows the corridor total.                                                    |
| Crashes                                       | `pilot.daily.errors` against `visitors`                                | Under 1 per 100 visitor-days                          | Few enough that most visitors never see the error screen.                                                                                      |

`pilot.shop_week` also has `recommended` and `alerts_shown`, to see where the funnel drops for one shop. Development and demo builds send nothing, so rehearsals never count.

## Getting the app onto phones

Visitors open the app in **Expo Go**, Expo's free app from the App Store and Google Play. We publish the JavaScript bundle with **EAS Update** on Expo's Free plan and print a QR code that opens it. No TestFlight, no Play Store, no native build.

### Expo's Free plan (checked 2026-11-27 on expo.dev/pricing and docs.expo.dev/billing)

- EAS Update: 1,000 monthly active users (a phone that downloads at least one update in a calendar month), 100 GiB of bandwidth, 20 GiB of storage, unlimited updates.
- EAS Build (not used): up to 15 Android and 15 iOS builds a month.
- "Free plan accounts cannot incur overage charges." Limits reset on the first day of each month. The docs don't say whether updates keep being served past the user limit, so if the pilot might pass 1,000 phones in a month, plan for the tunnel fallback below.
- The pages don't say whether sign-up asks for a card. If it does, stop: AGENTS.md rules out anything that needs one.

### Publishing (once, then before each event)

No Expo account was signed in when this was set up, so the first step is one login. Run these from the repo root:

1. `npx eas-cli@latest login` (the one login command; Free plan account).
2. `npx eas-cli@latest update:configure`. It adds `updates.url` and `extra.eas.projectId` to `app.json`. Commit that change. `app.json` already sets `runtimeVersion` to the `sdkVersion` policy, which gives `exposdk:58.0.0`, the runtime Expo Go runs.
3. Give the update the Supabase settings, which are public by design (the anon key only reaches what the migrations grant):
   `npx eas-cli@latest env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value <project URL> --visibility plaintext`
   and the same for `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
4. `npx eas-cli@latest update --channel pilot --environment production --message "Pilot, <event>"`.
5. The QR code and link:
   - QR (SVG): `https://qr.expo.dev/eas-update?slug=exp&projectId=<project id>&runtimeVersion=exposdk:58.0.0&channel=pilot`
   - The same with `&format=url` added gives the plain link to print under the code.
6. **Before printing flyers,** scan the code with Expo Go on one iPhone and one Android phone and reach My Day. Expo's docs disagree on whether Expo Go loads EAS updates: the QR code page says it does, while the "Using EAS Update" page says updates with a runtime version need a development build. If Expo Go won't open it, use the fallback.

**Fallback, also free:** on event day a team laptop runs `npx expo start --tunnel` with the Supabase settings in `.env`, and the flyer QR is the one Expo prints. It works only while that laptop is on and online, so it needs someone to watch it.

### Flyer: install steps for visitors

> **Local shops on your way to the game**
>
> 1. Install **Expo Go** from the App Store or Google Play. It's free.
> 2. Open your phone's camera (iPhone) or Expo Go's **Scan QR code** (Android) and scan this code.
> 3. Tap **Open in Expo Go**. You See LA opens. Pick your language, your event and a few interests.
>
> No account, no sign-up. Your location stays on your phone.
>
> A UCLA student project. Not affiliated with LA28 or the Olympic and Paralympic Games.

Spanish flyer:

> **Comercios locales de camino al partido**
>
> 1. Instala **Expo Go** desde App Store o Google Play. Es gratis.
> 2. Abre la cámara de tu teléfono (iPhone) o **Scan QR code** en Expo Go (Android) y escanea este código.
> 3. Toca **Open in Expo Go**. Se abre You See LA. Elige tu idioma, tu evento y algunos intereses.
>
> Sin cuenta ni registro. Tu ubicación se queda en tu teléfono.
>
> Un proyecto estudiantil de UCLA. No está afiliado con LA28 ni con los Juegos Olímpicos y Paralímpicos.

(Expo Go's own buttons are in English, so the Spanish flyer names them as Expo Go shows them.)

## The week before

- [ ] **Rerun the open-data pipeline** (docs/DATA.md, "Rerun the pipeline") on a normal connection, then compare it with what's live: `select id, name from public.shops where published` against the new `data/candidates.csv`. Flag every live shop that is gone from both OpenStreetMap and the LA City listing, or has closed in either. Visit or call before unpublishing it; don't remove a shop on the data alone.
- [ ] **Remind claimed owners** to confirm their event-day hours through their link. Message them through the contact they gave (`merchants.contact`), in their language. Don't resend the link itself in a message: their card has it, and a lost card gets a new link (docs/MERCHANTS.md).
- [ ] **Check photo permissions:** every `shops.photo` says `owner-provided` (sent through the link and approved, or handed over by the owner) or `team-taken-with-consent`, with a credit (docs/DATA.md, "Photos"). Ask the owner again if anyone on the team is unsure, and remove any photo nobody can vouch for.
- [ ] **Confirm the Supabase project is active:** open the dashboard; resume it if it was paused (free projects pause after about a week of little activity). Then open the app on a phone and confirm shops load.
- [ ] **Promote staging data:** if anything was tried in a staging project, load the reviewed data into the pilot project with `npm run db:seed` and `supabase db push`, never by editing the hosted tables by hand. Then `npm run db:test` locally.
- [ ] **Publish the update** for this event (above) and scan it on two phones.
- [ ] **Print** flyers and spare owner cards. Delete the card file afterwards.
- [ ] **Agree who's who** for the day (below) and share the support contact.

## Event day

| Who                                    | Watches                                                                                                              | Every                      |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Lead                                   | Messages from owners and visitors at the support contact; decides on unpublishing                                    | Continuously               |
| Data                                   | `select * from pilot.daily where day = current_date;` in the SQL editor, and the Supabase dashboard's project status | 30 minutes                 |
| Street team (2)                        | Flyers at the K Line stations and along Crenshaw; checks two or three shops open as listed                           | Through the walk-in window |
| Laptop (only with the tunnel fallback) | The `npx expo start --tunnel` window stays up                                                                        | Continuously               |

**Support contact:** the team's shared inbox, printed on the flyer and owner cards. Fill it in here before the event: `<support email>`.

**Unpublishing a shop in under a minute** (wrong hours, closed for good, an owner asks):

1. Dashboard, Table Editor, `shops`, find the shop by name.
2. Set `published` to false and save.
3. Add a `shop_updates` row: the shop's id, field `published`, source `team`, actor your name.

A phone gets the change the next time the app starts; one that already loaded the list keeps its copy until then (`tests/pilot.e2e.test.ts` checks both). Record events for it stop at once. To bring it back, set `published` to true.

**If Supabase is down or paused:** the app keeps working from its cached copy, then the bundled list. Check-ins and counts fail quietly. Resume the project and carry on.

## After the event

- [ ] **Pull the metrics** the next morning: `select * from pilot.totals;`, `select * from pilot.daily order by day;`, `select * from pilot.owners;` and `select * from pilot.shop_week order by added desc;`. Export them as CSV from the SQL editor. These are counts only.
- [ ] **Owner debriefs** with every shop that joined, in person or by their contact, in their language: did visitors mention the app, were the hours right, did the link work, would they use it again. Write notes in our own words; no recordings.
- [ ] **Write-up:** the metrics against the targets above, what owners said, what broke, and what we'd change. Name shops only with their owner's OK.
- [ ] **Delete** what docs/PRIVACY.md promises once the write-up is done: `delete from public.app_events; delete from public.checkins;` in the SQL editor, and note the date in the write-up.
- [ ] Tell owners how it went and whether their link keeps working.
