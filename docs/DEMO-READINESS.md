# Demo readiness

Baseline: main at `6124a7e`, before the demo changes. The isolated checkout preserves the existing local P16 edits. The start script rejected DEMO and passed with P14.

## Baseline screens

| Screen                  | Status  | Evidence                                                                                                                                                                                                                                        |
| ----------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Welcome and language | done    | WelcomeScreen and onboarding tests cover language switching and entry.                                                                                                                                                                          |
| 2. LA28 near you        | done    | NearbyScreen and iOS Expo Go show Kia Forum, 3.5 km, and 40 bundled shops.                                                                                                                                                                      |
| 3. Tickets              | done    | TicketsScreen renders local event time and a disabled Continue with a reason.                                                                                                                                                                   |
| 4. Interests            | done    | InterestsScreen groups interests and caps selections at five. RootLayout protects onboarding history.                                                                                                                                           |
| 5. My Day               | partial | useMyDay builds the timeline and ranks shops. The baseline demo origin yields only two recommendations and no quality labels.                                                                                                                   |
| 6. Map                  | partial | MapScreen has markers, route polylines, add, reorder and remove. Undo and custom callouts are absent.                                                                                                                                           |
| 7. Nearby alert         | partial | AlertHost and NearbySheet cover proximity, haptic and Reduce Motion. Script chooses a shop by detour alone and jumps then steps from the same control. The panel has no independent trigger or explanation when normal alert rules suppress it. |
| 8. Shop card            | partial | ShopScreen covers conditional fields, attribution and directions. The hours section shows the next transition but omits the day's full windows.                                                                                                 |
| Bottom tabs             | done    | app/(tabs)/_layout.tsx wires My Day, Map and You.                                                                                                                                                                                               |
| You                     | done    | YouScreen and its tests cover language, interests and tickets.                                                                                                                                                                                  |

## Baseline claims

| Pitch claim                                 | Verdict | Evidence                                                                                                                                |
| ------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Pick interests and add tickets              | true    | Tickets and Interests onboarding, then You.                                                                                             |
| Plan a day with local stops along the way   | partly  | My Day ranks real shops, with two recommendations from the baseline demo origin.                                                        |
| Tap a stop and the route updates            | true    | Map and My Day update route and leave-by through the shared plan.                                                                       |
| Walk past a matching shop and get an alert  | partly  | Tested with simulated fixtures. Planned shops, hours, history or a nearby competing shop can prevent the chosen demo alert.             |
| Score quality, novelty and family ownership | partly  | Ranking and reason formatting support the three flags. Bundled shops have zero sourced flags.                                           |
| Runs on iPhone and Android                  | partly  | Expo Go configuration targets both. iOS Simulator loaded the app. A physical run on both remains due.                                   |
| Your location stays on the phone            | partly  | Position is consumed locally by session, ranking and alert logic. Review configured backend isolation and external-map handoff wording. |

## Baseline checks

| Check              | Result                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| npm run check      | Pass. 54 suites and 368 tests passed, 2 suites and 9 tests skipped.                                                                                          |
| Typecheck and lint | Pass through npm run check.                                                                                                                                  |
| Tests              | Pass. Existing DB integration suites skip without the DB environment.                                                                                        |
| Strict i18n        | Pass. 0 errors and 0 draft strings.                                                                                                                          |
| Data               | 0 errors. Eight shops have unlisted hours.                                                                                                                   |
| Expo Doctor        | 19/20. Expo, Expo Router and Jest Expo differ from the expected versions.                                                                                    |
| Expo start         | Metro bundled 1,628 modules and iOS Expo Go displayed Nearby. Package advisories and Node color warnings appeared in the terminal. Full walkthrough pending. |

## Baseline edge states

| State               | Evidence                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Nothing recommended | useMyDay returns an empty list, but My Day calls any nonempty dataset with zero matches closed.                         |
| Every shop closed   | Ranking excludes closed shops. My Day uses the same copy as a pure match failure.                                       |
| Empty plan          | My Day still shows Now, Leave by, Arrive and Event start.                                                               |
| Missing photo       | PhotoOrPlaceholder uses a category icon.                                                                                |
| Hours not listed    | HoursBlock displays the unknown status and optional website.                                                            |
| No owner's pick     | ShopScreen omits the section.                                                                                           |
| Very long name      | Suggestion and shop titles wrap. Native visual check pending.                                                           |
| Largest system text | Existing tests exercise demo controls at 3.1×. Map has a fixed half-height canvas and the alert has no scrolling sheet. |
| Spanish             | Strict keys pass. Existing tests cover language selection and demo controls. Native walkthrough pending.                |

## Baseline demo data

| Item                                        | Hours and interest                               | Position                                                                            |
| ------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Swimming finals, day 1, July 22, 2028, 6 PM | Bundled ticket, noon simulated start             | SoFi Stadium                                                                        |
| Walk                                        | Noon from Hyde Park                              | Segmented path through the selected alert shop to SoFi                              |
| Black Lantern Books                         | Hours listed, Books                              | About 1 minute extra from the baseline route                                        |
| Pepper’s Jamaican & Belizean Kitchen        | Hours listed, Local eats and Caribbean & African | About 1 minute extra from the baseline route                                        |
| Earle’s on Crenshaw                         | 10 AM–9 PM                                       | Neighborhood restaurants                                                            | 34.015044, −118.334743 · 1 min |
| Other baseline recommendations              | None from the two eligible corridor records      | The next open shop is at least 18 minutes extra, beyond the 15-minute ranking limit |

Both eligible shops tie on rounded detour at noon. The existing script picks Black Lantern Books by ID. Its automatic interests use the most common categories across the entire dataset, regardless of how many shops are eligible along the walk.

## Baseline visual audit

| Rule                                                                  | Result | Evidence                                                                                           |
| --------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| Gradients, glass, glows, shadows, radius consistency and nested cards | Pass   | DESIGN.md street-sign tokens, Near You native capture, shared design components.                   |
| One icon set, no emoji or stock illustrations                         | Pass   | Icon and PhotoOrPlaceholder use Feather.                                                           |
| Left alignment, hierarchy and specific headline                       | Pass   | WelcomeScreen and native Nearby capture.                                                           |
| Deliberate type and body at least 15 pt                               | Pass   | Archivo and IBM Plex Sans, 16 pt body. Captions use 13 pt.                                         |
| Single accent and redundant selection signal                          | Pass   | Yellow controls pair fill with outline and checks.                                                 |
| No marketing filler or draft copy                                     | Pass   | Strict i18n.                                                                                       |
| Motion restricted to celebration and add                              | Fail   | DemoPanel and NearbySheet slide, and usePlanActions applies a transition to other edits.           |
| Map pins, callouts and line                                           | Fail   | MarkerBadge and ink polylines are custom. Native default callouts remain.                          |
| No visible placeholder tokens or raw IDs                              | Pass   | Strict i18n and data validation.                                                                   |
| Consistent spacing and 44 pt controls                                 | Fail   | DemoTitle long-press target has no minimum height. Map and alert need a largest-type layout check. |

## Final screens and visual review

Reviewed the iOS Expo Go captures at default size, then re-captured the map, shop card and surrounding flow after polishing. Scores are out of 5 against the baseline visual rules.

| Screen           | Status | Score | Final evidence                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | ------ | ----: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Welcome       | done   |     4 | [Welcome](screenshots/01-welcome.png) uses the shared typography and language chips. The demo build bypasses device location.                                                                                                                                                                                                                        |
| 2. LA28 near you | done   |     4 | [Nearby](screenshots/02-nearby.png) shows Kia Forum at 7.1 km and 38 shops from bundled data.                                                                                                                                                                                                                                                        |
| 3. Tickets       | done   |     4 | [Tickets](screenshots/03-tickets.png) labels the demo event and explains why Continue is disabled.                                                                                                                                                                                                                                                   |
| 4. Interests     | done   |     4 | [Interests](screenshots/04-interests.png) groups named choices, shows the selection count and caps it at five.                                                                                                                                                                                                                                       |
| 5. My Day        | done   |     5 | [Before](screenshots/before/05-my-day.png) · [After](screenshots/05-my-day.png) · [Dulan’s added](screenshots/demo-stop-added.png). The route summary puts leave-by and planned stops above the suggestions. [All Chill photo](screenshots/food-stop-photo.png).                                                                                                                                         |
| 6. Map           | done   |     4 | [Before](screenshots/before/06-map.png) · [After](screenshots/06-map.png) · [Custom callout](screenshots/demo-map-callout.png) · [Undo](screenshots/demo-map-undo.png). Ink line, muted Apple tiles, labeled legend, differentiated pins and a five-second undo. The close shop pins can overlap at corridor zoom. The list offers the same actions. |
| 7. Nearby alert  | done   |     4 | [Before](screenshots/before/07-alert.png) · [After](screenshots/07-alert.png). The sheet scrolls at large sizes and the confetti has the single accent. Normal proximity and stage recovery are separate actions.                                                                                                                                    |
| 8. Shop card     | done   |     5 | [Before](screenshots/before/08-shop.png) · [After](screenshots/08-shop.png) · [Hours and attribution](screenshots/demo-shop-hours-credit.png). The card starts with the shop identity and a category plate, then shows reasons, hours and directions.                                                                                                |
| Bottom tabs      | done   |     4 | [My Day](screenshots/05-my-day.png), [Map](screenshots/06-map.png), [You](screenshots/09-you.png), with Spanish [Tú](screenshots/demo-spanish.png).                                                                                                                                                                                                  |
| You              | done   |     4 | [Before](screenshots/before/09-you.png) · [After](screenshots/09-you.png). Visitors can switch language and edit tickets and interests. Save updates the plan, and Cancel drops the draft. The baseline summary displayed both but offered no edit action.                                                                                           |

The shared street-sign palette and typography stay in place. The second review round used a flat Back button in the shop card, distinct map marker treatments, and a framed category placeholder. A standard iOS navigation transition remains. No extra app animation runs on removal, reordering, or opening the demo panel.

| Visual rule                                             | Final                                                                                                                                                                                            |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gradients, glass, glows, heavy shadows and nested cards | Pass. Flat surfaces and shared radii.                                                                                                                                                            |
| Icon consistency and photo permission                   | Pass. Feather and category plates. No asset was added for a shop without a permitted photo.                                                                                                      |
| Alignment, hierarchy, typography, 15 pt body minimum    | Pass. Left-aligned hierarchy, Archivo for titles and 16 pt IBM Plex Sans body.                                                                                                                   |
| Accent and non-color signaling                          | Pass. Yellow highlights actions, selection and planned pins. Checks, labels, numerals and shapes carry the corresponding meaning.                                                                |
| Copy                                                    | Pass. Strict locale validation finds no draft or banned labels.                                                                                                                                  |
| Motion                                                  | Pass. Confetti and the short Add transition are the only custom animations.                                                                                                                      |
| Map                                                     | Pass. Muted tiles, dark solid/dashed route, custom callout and legend. Apple Maps exposes some individual markers generically to assistive technology. Use the named list actions below the map. |
| Visible placeholders and raw IDs                        | Pass. Missing data uses explicit text or is omitted. Missing venue labels use a translated fallback.                                                                                             |
| Spacing and touch                                       | Pass. iOS reports 44 pt hit areas around the plotted symbols. The list has equivalent named actions.                                                                                             |

## Final claims

| Pitch claim                                 | Verdict           | Evidence                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pick interests and add tickets              | true              | Tickets and Interests, with editing in You.                                                                                                                                                                                                                                                                    |
| Plan a day with local stops along the way   | true              | My Day shows a timed plan and five ranked corridor suggestions at noon.                                                                                                                                                                                                                                        |
| Tap a stop and the route updates            | true              | Add Dulan’s. Leave-by moves from 3:26 PM to 3:08 PM. The Map shows stop 1.                                                                                                                                                                                                                                     |
| Walk past a matching shop and get an alert  | true              | Scripted position 47 is outside the radius. Position 48 triggers the Black Lantern Books sheet through the ordinary proximity logic.                                                                                                                                                                           |
| Score quality, novelty and family ownership | true              | Dulan’s shows family ownership, Dulan’s shows recognized quality, and All Chill and Black Lantern show novelty. The reason tags and scores are tested against the bundle.                                                                                                                                      |
| Runs on iPhone and Android                  | partly verified   | iOS Simulator used actual Expo Go. The Android bundle exported successfully. The physical iPhone and Android checks remain on the run sheet.                                                                                                                                                                   |
| Your location stays on the phone            | true for the demo | With the explicit demo flag, onboarding uses a simulated position and the repositories stay bundled even if backend credentials are configured. Privacy flow tests check app requests for device coordinates in the pilot path. Directions hands only the public shop destination to the maps app when tapped. |

## Demo data after the pass

The ticket is Swimming finals, day 1, July 22, 2028 at 6:00 PM Pacific at SoFi Stadium. The simulated clock is noon. The 79 positions start at Expo/Crenshaw, pass Black Lantern Books, and end at SoFi. Picks are Bakeries and sweets, Neighborhood restaurants, and Bookstores. The venue and corridor coordinates come from the previously imported data. Distances under the suggestions are ranking estimates. Where there is a bundled street leg, the route and leave-by use it.

| My Day order                         | Saturday hours in bundle | Matching category        | Position and extra walking estimate |
| ------------------------------------ | ------------------------ | ------------------------ | ----------------------------------- |
| Dulan’s on Crenshaw                  | 10 AM–9 PM               | Neighborhood restaurants | 33.99853, −118.331188 · 2 min       |
| All Chill Inc                        | Noon–7 PM                | Bakeries and sweets      | 34.004416, −118.332084 · 1 min      |
| Black Lantern Books, alert shop      | Noon–7 PM                | Bookstores               | 33.979473, −118.335378 · 1 min      |
| Pepper’s Jamaican & Belizean Kitchen | 11 AM–9 PM               | Neighborhood restaurants | 33.977192, −118.330342 · 3 min      |

Black Lantern Books’ record has Saturday hours, address, website and an editorial reason. Its official About page confirms the address, the Saturday hours and the Legacy Library. All Chill calls itself a hip-hop ice cream shop. Dulan’s own history and the L.A. Times’ Gold Award write-up support its labels. Candidate notes record each source. Hotville’s former storefront was excluded after its own site directed customers to the truck. No owner’s pick, image, price, hours or languages were guessed. [Black Lantern Books](https://blacklanternbooks.com/about-us) · [All Chill](https://www.allchillinc.com/) · [Dulan’s](https://dulansoulfood.com/story) · [L.A. Times Gold Award](https://www.latimes.com/food/story/2025-11-30/2025-jonathan-gold-award-winner-greg-dulan-soul-food-dulans-on-crenshaw) · [Hotville Chicken](https://www.hotvillechicken.com/)

## Final edge states

| State                                       | Evidence                                                                                                                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nothing recommended                         | [No recommendations](screenshots/edge-no-recommendations.png) shows the distinct no-match copy after setting the demo clock to 5 PM.                                                 |
| Every shop closed                           | My Day's closed-data test verifies the closed-state copy and zero add actions. This state is covered by the test fixture only.                                                       |
| Empty plan                                  | [My Day](screenshots/05-my-day.png) begins with no stops. You’s ticket editor test verifies removing the last ticket clears its plan.                                                |
| Missing photo, hours, price or owner’s pick | [Missing fields](screenshots/edge-missing-fields-es.png) uses a real bundled 1st Wok record. The shop card tests verify conditional hiding, website link and attribution.            |
| Very long name                              | [Long shop name](screenshots/edge-long-shop-name.png) shows Pepper’s title wrapping above its actions.                                                                               |
| Largest system text                         | Native [My Day](screenshots/edge-largest-my-day-es.png) and [Map](screenshots/edge-largest-map-es.png), plus largest-size render coverage of the onboarding, shop and demo controls. |
| Second language                             | Strict locale pass, native [Tú](screenshots/demo-spanish.png) and Spanish large-text frames. Proper names stay as published.                                                         |
| Reduce Motion                               | Alert behavior test verifies the absence of confetti. A physical haptic check remains.                                                                                               |
| Tiles temporarily unavailable               | The route and markers render independently of the tiles. Verify the actual tile-outage behavior in Expo Go on presentation hardware.                                                 |

## Final checks

| Check                       | Result                                                                                                                                                      |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm run check               | Pass. 55 Jest suites and 374 tests passed. Two suites and nine tests need a local database environment and were skipped here.                               |
| Native boot and walkthrough | iOS Simulator and Expo Go. The app bundled and the rehearsed path had no red or yellow app overlay. The navigation warning on direct-linked Back was fixed. |
| Expo Doctor                 | 20/20 checks passed.                                                                                                                                        |
| Strict locale check         | 0 errors and 0 draft strings.                                                                                                                               |
| Data check                  | 0 errors. Eight records have unlisted hours and use an honest fallback.                                                                                     |

The [silent Simulator recording](demo-run.mp4) runs exactly 120.000 seconds. It follows the timed run sheet through the regular location alert and the Spanish switch. Use the [two-minute run sheet](DEMO-2MIN.md) for real-phone checks and rehearsal. The [cue card](DEMO-2MIN-CUES.md) is for the presenter.

The latest pass adds a credited neighborhood photograph to Welcome, a route summary with an expandable timeline, and credited merchant photography in the classroom demo. Ackee Bamboo’s former address was removed from the corridor catalog after the business confirmed its closure. The cue card follows the recorded walkthrough. [Photo sources](../assets/guide/README.md) · [Ackee Bamboo locations](https://ackeebamboo.com/contact-us/)

**Demo-ready**
