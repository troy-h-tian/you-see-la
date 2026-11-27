# Manual QA checklist

Run this on one iPhone and one Android phone in Expo Go before the freeze and before every demo. Tick each line per platform. Anything that fails gets a GitHub issue with the step number.

A Maestro flow wasn't added: Maestro drives a simulator or a USB phone, and the build environment for P8 had neither, so it couldn't be run three times in a row as the prompt asks. The automated stand-in is `src/features/demo/__tests__/demoFlow.test.tsx`, which walks the whole demo path through the demo controls on every `npm run check`.

## Setup

1. `npm ci`, then `npm start`, and open the app in Expo Go on each phone.
2. Text size at the default, Reduce Motion off, VoiceOver and TalkBack off.
3. Hold the **My Day** title for 2 seconds (or start fresh) and tap **Reset to first launch**.

## 1. The demo path

| #    | Step                                                                               | Expected                                                                                                               | iOS | Android |
| ---- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| 1.1  | Open the app                                                                       | Welcome, with English and Español. No sign-in.                                                                         | ☐   | ☐       |
| 1.2  | Tap **Español**, then **English**                                                  | Every word on the screen switches at once, both ways.                                                                  | ☐   | ☐       |
| 1.3  | **Get started**, then **Use the demo walk**                                        | LA28 is happening near you: nearest venue with its distance, and the shop count.                                       | ☐   | ☐       |
| 1.4  | **Back**, then **Get started** again                                               | Back returns to Welcome.                                                                                               | ☐   | ☐       |
| 1.5  | **Continue**                                                                       | Tickets. Continue is disabled, and the reason shows above it.                                                          | ☐   | ☐       |
| 1.6  | Pick **Swimming finals, day 1**, **Continue**                                      | Interests, with "0 picked".                                                                                            | ☐   | ☐       |
| 1.7  | Pick five interests, then try a sixth                                              | The sixth won't select, and the limit note shows.                                                                      | ☐   | ☐       |
| 1.8  | Unpick down to the interest the demo controls name, plus one more. **Show my day** | My Day: now, leave by, arrive by, event start, and suggestions with reasons.                                           | ☐   | ☐       |
| 1.9  | Swipe back, or press Android Back                                                  | Stays in the app's tabs. Onboarding never comes back.                                                                  | ☐   | ☐       |
| 1.10 | **Add stop** on a suggestion                                                       | The stop appears, leave-by moves earlier, an Undo bar shows.                                                           | ☐   | ☐       |
| 1.11 | **Undo**                                                                           | The plan is exactly as before.                                                                                         | ☐   | ☐       |
| 1.12 | Add two stops, then **Earlier**, **Later** and **Remove**                          | Order and leave-by update each time.                                                                                   | ☐   | ☐       |
| 1.13 | **Map** tab                                                                        | Map tiles load, You, venue and stops show, dashed lines join stops in order, the note says they aren't walking routes. | ☐   | ☐       |
| 1.14 | Tap a suggestion marker, then its callout                                          | It joins the route, "Route updated. Leave by …" shows.                                                                 | ☐   | ☐       |
| 1.15 | **You** tab                                                                        | Language chips, the ticket, the interests, About, Start over.                                                          | ☐   | ☐       |
| 1.16 | **Español** on You, then My Day and Map                                            | Both screens in Spanish, times in Spanish format. Switch back to English.                                              | ☐   | ☐       |
| 1.17 | Hold the My Day title 2 seconds                                                    | Demo controls open. The Script section names a shop.                                                                   | ☐   | ☐       |
| 1.18 | **3:00 PM**, then **12:00 PM**                                                     | "Demo time" changes, My Day's "Now" follows.                                                                           | ☐   | ☐       |
| 1.19 | **Jump to the alert**                                                              | The controls close. A moment later the nearby alert opens with a light haptic and one burst of confetti.               | ☐   | ☐       |
| 1.20 | **See the shop**                                                                   | The shop card for the named shop, with its hours.                                                                      | ☐   | ☐       |
| 1.21 | **Directions**                                                                     | The platform's maps app opens with walking directions. Come back to the app.                                           | ☐   | ☐       |
| 1.22 | **Add to my day**, then **Remove from my day**                                     | The button and My Day follow each tap.                                                                                 | ☐   | ☐       |
| 1.23 | Demo controls, **Reset to first launch**                                           | Welcome, in the phone's language, with nothing picked.                                                                 | ☐   | ☐       |
| 1.24 | You tab, **Start over**, then **Cancel**; then **Start over** twice                | Cancel keeps everything. Confirming opens Welcome.                                                                     | ☐   | ☐       |

## 2. Edge states

| #   | State               | How to get it                                                                                                                        | Expected                                                                                                                                                       | iOS | Android |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| 2.1 | No shop data        | `shops.json` is `[]`                                                                                                                 | "No shops to suggest yet. The shop list for the corridor isn't loaded." on My Day, "No shops to show yet." on Map, and the controls say the walk has no alert. | ☐   | ☐       |
| 2.2 | All shops closed    | The latest clock preset is 5:00 PM, so this only shows if the data has no shop open then. `myDay.test.tsx` covers it on every check. | "Nothing open on your route before the event."                                                                                                                 | ☐   | ☐       |
| 2.3 | Nothing in the plan | Fresh start, no stops added                                                                                                          | "No stops yet. Add one from the list below or from the map."                                                                                                   | ☐   | ☐       |
| 2.4 | Missing photo       | Any shop (no photos are listed yet)                                                                                                  | A plain placeholder with the category icon, never an empty box.                                                                                                | ☐   | ☐       |
| 2.5 | Hours not listed    | A shop with no hours                                                                                                                 | "Hours not listed", and the website link if the shop has one.                                                                                                  | ☐   | ☐       |
| 2.6 | No owner's pick     | Most shops                                                                                                                           | No Owner's pick heading at all, not an empty one.                                                                                                              | ☐   | ☐       |
| 2.7 | Very long shop name | The longest name in the data                                                                                                         | Wraps on My Day, Map, the alert and the shop card. Nothing truncates or overlaps.                                                                              | ☐   | ☐       |
| 2.8 | Late                | Clock to 5:00 PM with stops added                                                                                                    | "Leave now", and the arrive row says you'll have less time to spare.                                                                                           | ☐   | ☐       |
| 2.9 | Unknown shop        | Not reachable by tapping. `tests/routes.test.tsx` covers it on every check.                                                          | "We couldn't find this shop." with Back.                                                                                                                       | n/a | n/a     |

## 3. Accessibility

| #   | Check                                                         | Expected                                                                                                                                                 | iOS | Android |
| --- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| 3.1 | VoiceOver / TalkBack over 1.1 to 1.23                         | Every control reads its name and role, chips read as checkboxes with their state, headings read as headings. Focus lands inside the alert when it opens. | ☐   | ☐       |
| 3.2 | Demo controls with a screen reader                            | The My Day title reads as a heading and offers "Open demo controls" as an action.                                                                        | ☐   | ☐       |
| 3.3 | Largest text size (Settings > Accessibility) over 1.1 to 1.23 | Every screen scrolls, rows stack, nothing is cut off or overlaps, buttons keep their labels.                                                             | ☐   | ☐       |
| 3.4 | Reduce Motion on, then 1.10 and 1.19                          | Stops appear without the layout animation. The alert appears without sliding and without confetti.                                                       | ☐   | ☐       |
| 3.5 | Touch targets                                                 | Every button, chip and row is easy to hit with a thumb (at least 44 pt).                                                                                 | ☐   | ☐       |
| 3.6 | Contrast                                                      | Text is readable in bright light at full brightness. `npm test` checks every token pair against WCAG AA.                                                 | ☐   | ☐       |
| 3.7 | Data credit                                                   | "© OpenStreetMap contributors" shows on My Day, Map and every shop card.                                                                                 | ☐   | ☐       |

## 4. Real location and check-ins

Run these on a phone outside the demo walk, after **Get started**.

| #   | Step                                                                  | Expected                                                                                              | iOS | Android |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --- | ------- |
| 4.1 | **Use my location**, then **Allow** on the phone's prompt             | LA28 is happening near you, with the venue nearest where you stand.                                   | ☐   | ☐       |
| 4.2 | Reset, **Use my location**, then **Don't allow**                      | The station list, with "No problem. Pick the station nearest you instead." Continue waits for a pick. | ☐   | ☐       |
| 4.3 | Pick a station, finish onboarding                                     | My Day and Map work from that station. The app never asks for location again in this session.         | ☐   | ☐       |
| 4.4 | Turn location off for Expo Go in Settings, reset, **Use my location** | The station list says location is off and how to turn it on.                                          | ☐   | ☐       |
| 4.5 | With location on, walk past a shop that matches an interest, app open | The nearby alert opens within about 150 m. It doesn't fire again for the same shop.                   | ☐   | ☐       |
| 4.6 | Lock the phone while walking past another match                       | No alert while locked or in the background (Expo Go can't, docs/PRIVACY.md).                          | ☐   | ☐       |
| 4.7 | With the backend set up, open a shop card far from it                 | **I went** is off, with "You can check in once you're at the shop."                                   | ☐   | ☐       |
| 4.8 | At the shop, **I went**, then **I went** again                        | "Thanks. We counted your visit.", then "You already checked in here today."                           | ☐   | ☐       |
| 4.9 | Demo controls while on real location                                  | They say the app follows this phone; a clock or walk button switches back to the demo walk.           | ☐   | ☐       |

## 5. Pilot build

Run these on the published pilot update (docs/PILOT.md), not a development build, with the backend set up.

| #   | Step                                                                            | Expected                                                                                                                               | iOS | Android |
| --- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| 5.1 | Install Expo Go and scan the flyer's code, following only the flyer             | The app opens on the welcome screen, then reaches My Day.                                                                              | ☐   | ☐       |
| 5.2 | You tab, **Privacy**                                                            | Your privacy, with location, I went, what we count, how long we keep it, what we never collect and who stores it. Back returns to You. | ☐   | ☐       |
| 5.3 | Open the app, add a stop, remove it, then check `pilot.daily` in the SQL editor | Today's row counts one more visitor, one stop added and one removed.                                                                   | ☐   | ☐       |
| 5.4 | Unpublish a test shop in the dashboard, then close and reopen the app           | The shop is gone from My Day and Map. Publish it again afterwards.                                                                     | ☐   | ☐       |
