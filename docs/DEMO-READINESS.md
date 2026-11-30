# Demo readiness

Baseline: main at `6124a7e`, before the demo changes. The isolated checkout preserves the existing local P16 edits. The start script rejected DEMO and passed with P14.

## Baseline screens

| Screen | Status | Evidence |
| --- | --- | --- |
| 1. Welcome and language | done | WelcomeScreen and onboarding tests cover language switching and entry. |
| 2. LA28 near you | done | NearbyScreen and iOS Expo Go show Kia Forum, 3.5 km, and 40 bundled shops. |
| 3. Tickets | done | TicketsScreen renders local event time and a disabled Continue with a reason. |
| 4. Interests | done | InterestsScreen groups interests and caps selections at five. RootLayout protects onboarding history. |
| 5. My Day | partial | useMyDay builds the timeline and ranks shops. The baseline demo origin yields only two recommendations and no quality labels. |
| 6. Map | partial | MapScreen has markers, route polylines, add, reorder and remove. Undo and custom callouts are absent. |
| 7. Nearby alert | partial | AlertHost and NearbySheet cover proximity, haptic and Reduce Motion. Script chooses a shop by detour alone and jumps then steps from the same control. The panel has no independent trigger or explanation when normal alert rules suppress it. |
| 8. Shop card | partial | ShopScreen covers conditional fields, attribution and directions. The hours section shows the next transition but omits the day's full windows. |
| Bottom tabs | done | app/(tabs)/_layout.tsx wires My Day, Map and You. |
| You | done | YouScreen and its tests cover language, interests and tickets. |

## Baseline claims

| Pitch claim | Verdict | Evidence |
| --- | --- | --- |
| Pick interests and add tickets | true | Tickets and Interests onboarding, then You. |
| Plan a day with local stops along the way | partly | My Day ranks real shops, with two recommendations from the baseline demo origin. |
| Tap a stop and the route updates | true | Map and My Day update route and leave-by through the shared plan. |
| Walk past a matching shop and get an alert | partly | Tested with simulated fixtures. Planned shops, hours, history or a nearby competing shop can prevent the chosen demo alert. |
| Score quality, novelty and family ownership | partly | Ranking and reason formatting support the three flags. Bundled shops have zero sourced flags. |
| Runs on iPhone and Android | partly | Expo Go configuration targets both. iOS Simulator loaded the app. A physical run on both remains due. |
| Your location stays on the phone | partly | Position is consumed locally by session, ranking and alert logic. Review configured backend isolation and external-map handoff wording. |

## Baseline checks

| Check | Result |
| --- | --- |
| npm run check | Pass. 54 suites and 368 tests passed, 2 suites and 9 tests skipped. |
| Typecheck and lint | Pass through npm run check. |
| Tests | Pass. Existing DB integration suites skip without the DB environment. |
| Strict i18n | Pass. 0 errors and 0 draft strings. |
| Data | 0 errors. Eight shops have unlisted hours. |
| Expo Doctor | 19/20. Expo, Expo Router and Jest Expo differ from the expected versions. |
| Expo start | Metro bundled 1,628 modules and iOS Expo Go displayed Nearby. Package advisories and Node color warnings appeared in the terminal. Full walkthrough pending. |

## Baseline edge states

| State | Evidence |
| --- | --- |
| Nothing recommended | useMyDay returns an empty list, but My Day calls any nonempty dataset with zero matches closed. |
| Every shop closed | Ranking excludes closed shops. My Day uses the same copy as a pure match failure. |
| Empty plan | My Day still shows Now, Leave by, Arrive and Event start. |
| Missing photo | PhotoOrPlaceholder uses a category icon. |
| Hours not listed | HoursBlock displays the unknown status and optional website. |
| No owner's pick | ShopScreen omits the section. |
| Very long name | Suggestion and shop titles wrap. Native visual check pending. |
| Largest system text | Existing tests exercise demo controls at 3.1×. Map has a fixed half-height canvas and the alert has no scrolling sheet. |
| Spanish | Strict keys pass. Existing tests cover language selection and demo controls. Native walkthrough pending. |

## Baseline demo data

| Item | Hours and interest | Position |
| --- | --- | --- |
| Swimming finals, day 1, July 22, 2028, 6 PM | Bundled ticket, noon simulated start | SoFi Stadium |
| Walk | Noon from Hyde Park | Segmented path through the selected alert shop to SoFi |
| Black Lantern Books | Hours listed, Books | About 1 minute extra from the baseline route |
| Pepper’s Jamaican & Belizean Kitchen | Hours listed, Local eats and Caribbean & African | About 1 minute extra from the baseline route |
| Other baseline recommendations | None from the two eligible corridor records | The next open shop is at least 18 minutes extra, beyond the 15-minute ranking limit |

Both eligible shops tie on rounded detour at noon. The existing script picks Black Lantern Books by ID. Its automatic interests use the most common categories across the entire dataset, regardless of how many shops are eligible along the walk.

## Baseline visual audit

| Rule | Result | Evidence |
| --- | --- | --- |
| Gradients, glass, glows, shadows, radius consistency and nested cards | Pass | DESIGN.md street-sign tokens, Near You native capture, shared design components. |
| One icon set, no emoji or stock illustrations | Pass | Icon and PhotoOrPlaceholder use Feather. |
| Left alignment, hierarchy and specific headline | Pass | WelcomeScreen and native Nearby capture. |
| Deliberate type and body at least 15 pt | Pass | Archivo and IBM Plex Sans, 16 pt body. Captions use 13 pt. |
| Single accent and redundant selection signal | Pass | Yellow controls pair fill with outline and checks. |
| No marketing filler or draft copy | Pass | Strict i18n. |
| Motion restricted to celebration and add | Fail | DemoPanel and NearbySheet slide, and usePlanActions applies a transition to other edits. |
| Map pins, callouts and line | Fail | MarkerBadge and ink polylines are custom. Native default callouts remain. |
| No visible placeholder tokens or raw IDs | Pass | Strict i18n and data validation. |
| Consistent spacing and 44 pt controls | Fail | DemoTitle long-press target has no minimum height. Map and alert need a largest-type layout check. |
