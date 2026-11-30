# You See LA · Two-minute live demo

Ben runs one phone in Expo Go and speaks while tapping. Start the clock on Welcome and hand back at 2:00.

## Five minutes before

- Charge the phone, turn on Do Not Disturb, raise brightness, and turn off auto-lock. Use the default text size and turn Reduce Motion off for rehearsal and presentation.
- Update Expo Go. Start the project with `EXPO_PUBLIC_DEMO=1 npx expo start` and load it over the same Wi-Fi or an Expo tunnel. Dismiss Expo Go’s first-run developer tip if it appears and wait for Welcome.
- Tap **Skip setup as the demo visitor**, open **Map** once to warm the tiles, and return to **My Day**.
- Hold **My Day** for two seconds. Tap **Set demo clock to noon**, then scroll to **Reset to first launch**. Reset opens Welcome and also restores noon, clears the plan and alert history, and resets the walk. Select **English** if the phone defaults to Spanish.
- Test screen mirroring. Open the backup video on the presentation computer at 0:00 and keep the cue card nearby.

## 2:00 run sheet

| Time      | Screen                              | Tap                                                                                                                                                                                                                             | Say                                                                                                                                                                           |
| --------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:10 | Welcome                             | **English** → **Get started**.                                                                                                                                                                                                  | “I’ve got a ticket to the swimming finals at SoFi. I’m starting at Expo/Crenshaw.”                                                                                            |
| 0:10–0:35 | LA28 near you → Tickets → Interests | Point to the 39 shops and nearest venue → **Continue** → **Swimming finals, day 1** → **Continue** → **Bakeries and sweets**, **Neighborhood restaurants**, **Bookstores** → **Show my day**.                                   | “These shops come from public business records, filtered to independent local shops. I’ll add my ticket and pick what I like.”                                                |
| 0:35–0:55 | My Day                              | Point to **Leave by 3:26 PM** and **On your way**. Point to Dulan’s reason chips and walking estimate. Briefly scroll to All Chill if there’s time, then return to Dulan’s.                                                     | “There’s time for a stop. Dulan’s matches my interests, is family-owned, and is recognized for quality. The recommendations also look for something unusual, like All Chill.” |
| 0:55–1:20 | My Day → Map                        | Tap **Add stop** on **Dulan’s on Crenshaw**. Point to the planned stop and **Leave by 3:08 PM**. Tap **Map** and point to stop **1** on the ink route.                                                                          | “One tap puts Dulan’s on my route. The leave-by time moves earlier so I can stop and still get to SoFi.”                                                                      |
| 1:20–1:40 | My Day → nearby alert               | Return to **My Day**. Scroll to the top if needed. Hold **My Day** two seconds → **Jump just before the alert** → hold **My Day** again → **Next step**. Pause for the burst and point to **Bookstores**. Tap **See the shop**. | “I’ll take one step on the simulated walk. There’s Black Lantern Books, and it knows I picked bookstores. That location stays on this phone.”                                 |
| 1:40–1:55 | Shop card → You                     | Point to **Directions** and **Open now**. Point to today’s hours and the OpenStreetMap credit. Scroll if needed, then return to the top. Tap **Back** → **You** → **Español**.                                                  | “I can check the hours and get walking directions. The same app runs in Expo Go on iPhone and Android. Here’s Spanish for visitors and shop owners who prefer it.”            |
| 1:55–2:00 | Tú                                  | Leave the translated screen visible.                                                                                                                                                                                            | “That’s one local stop on the way to the Games. Back to the team.”                                                                                                            |

## Recovery by beat

| Beat              | Recover live                                                                                                                                                                                                                          | Backup cue |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Welcome           | If My Day is already showing, hold its title → **Reset to first launch**. If Expo Go is on its home screen, reopen the project.                                                                                                       | 0:00       |
| Onboarding        | If progress stalls, use **Back** to reach Welcome and tap **Skip setup as the demo visitor**. It opens My Day with the event, interests and Dulan’s already planned. Skip the add tap and show the route with stop 1.                 | 0:10       |
| My Day            | Hold **My Day** → **Set demo clock to noon** → **Close**. If the plan or interests are wrong, reopen the panel and choose **Skip setup as the demo visitor**.                                                                         | 0:35       |
| Add a stop        | If Dulan’s is already in the timeline, go straight to **Map**. If tiles are blank, point to the route and list. If you removed the stop by mistake, go back to My Day and add it again.                                               | 0:55       |
| Nearby alert      | Hold **My Day** → **Trigger alert now** → **See the shop**. If disabled because Bookstores was skipped, use **Skip setup as the demo visitor** first.                                                                                 | 1:20       |
| Shop and language | If the card didn’t open, return to My Day and tap **Black Lantern Books** in **On your way**, or reopen **Trigger alert now** → **See the shop**. If switching language from You is blocked, hold **My Day** → **Switch to Español**. | 1:40       |
| Close             | Keep the current screen visible and hand back on time. If the app crashes at any beat, play the recording from that beat.                                                                                                             | 1:55       |

## What to say about the data

Say “from public business records, filtered to independent local shops.” The published hours can change. The demonstration uses a scripted location and clock with bundled walking estimates. Leave live GPS, live routing, owner accounts and private ranking inputs out of the pitch. Directions opens the shop destination in the phone’s maps service when tapped.

## 30-second cut

| Time      | Tap                                                                                                     | Say                                                         |
| --------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 0:00–0:10 | Preload My Day at noon through onboarding with no planned stops. Tap **Add stop** on Dulan’s → **Map**. | “One tap adds Dulan’s. The route and leave-by time update.” |
| 0:10–0:22 | **My Day** → hold the title → **Trigger alert now** → **See the shop**.                                 | “Here’s a bookstore that matches my interests.”             |
| 0:22–0:30 | Point to **Open now** and **Directions**.                                                               | “I can check the hours and stop on the way to SoFi.”        |

## On a real phone

- Run the full flow twice in a row under 2:00 on one iPhone and one Android in Expo Go. Use a stopwatch and land the handoff at 2:00.
- Verify trigger, confetti and light haptic. Turn on Reduce Motion and repeat to verify the sheet appears without confetti.
- Open **Directions** from the shop and verify walking mode opens in Apple Maps on iPhone and Google Maps on Android. Return to the app.
- With the project loaded, check the map without connectivity and switch to Spanish at the largest system text size. Check that markers, route, controls and the alert’s three buttons are usable.
- Record a complete spoken backup with the presentation phone’s screen recorder. Keep the Simulator recording as a silent visual reference.
- Optional before Demo Day. If a shop owner gives consent, add their photo and owner’s pick through [the data process](DATA.md).
