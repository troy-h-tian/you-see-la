# Archived rehearsal script (12 minutes)

Use [the two-minute run sheet](DEMO-2MIN.md) and [cue card](DEMO-2MIN-CUES.md) for Demo Day. The original rehearsal below describes the earlier controls and catalog.

The demo runs on one phone in Expo Go, mirrored to the projector. Everything the audience sees is the real app on the simulated clock and walk, driven from the demo controls.

**Before you can demo:** `src/data/shops.json` must hold the real import (see docs/DATA.md). With an empty shop list the app shows its honest empty states ("No shops to suggest yet"), and the walk has no alert. The demo controls say which shop the walk passes, so check them in the pre-demo checklist below.

## Roles

| Role     | Does                                                          | Suggested      |
| -------- | ------------------------------------------------------------- | -------------- |
| Lead     | Opens, frames the problem, closes and takes questions         | Parsa          |
| Driver   | Holds the phone and does every tap, says what they're tapping | Benjamin       |
| Narrator | Talks over screens 5 to 8: data, ranking, accessibility       | Troy           |
| Personas | Opens with the two people the app is for                      | Meera and Neha |

Swap names freely. Keep one Driver, so nobody reaches for the phone mid-sentence.

## The demo controls

Hold the **My Day** title for 2 seconds. They exist in development builds (`npm start`) and in any build made with `EXPO_PUBLIC_DEMO=1`. They show:

- **Script:** "The walk passes {shop}." and "Pick {interest} on the interests screen so it alerts." The shop is picked from the data: it has hours listed, it's open at noon on the demo day, and it adds the least walking on the way to the venue, so the audience sees a full shop card.
- **Clock:** 12:00 PM, 3:00 PM and 5:00 PM on Saturday, July 22, 2028. The walk is planned at noon.
- **Walk:** "Jump to the alert" closes the controls and, a moment later, takes the one step that brings the alert shop into range. "Next step" closes them and takes one step. "Restart the walk" goes back to the station.
- **Language:** Switch to Español, or back to English.
- **Demo visitor:** "Skip setup as the demo visitor" lands on My Day as if onboarding had just finished: the demo ticket, the interest the walk's alert needs plus the two with the most shops, and the best-ranked other shop already added, in the language on screen. Every pick comes from the data. The same button sits under **Get started** on Welcome, for rehearsals and for jumping back in after a crash. The alert shop is never pre-added, so "Jump to the alert" still works.
- **Start the demo over:** "Reset to first launch" clears every choice and opens Welcome in the phone's language.

The walk doesn't move the clock. Set the clock first, then walk.

## Beat by beat

| Time        | Who              | Screen                         | Tap                                                                                                                                     | The audience should notice                                                                                                                                                                                                                                   |
| ----------- | ---------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0:00–1:30   | Personas         | None (slides or nothing)       | Nothing                                                                                                                                 | Two people: a visitor heading to a match at SoFi with two free hours, and a family shop on Crenshaw that sees none of that crowd.                                                                                                                            |
| 1:30–2:30   | Lead, Driver     | 1. Welcome                     | **Español**, then **English**, then **Get started**, then **Use the demo walk**                                                         | No sign-in. Every word switches language at once.                                                                                                                                                                                                            |
| 2:30–3:15   | Driver           | 2. LA28 is happening near you  | **Continue**                                                                                                                            | The nearest venue and the shop count come from the data, not from us.                                                                                                                                                                                        |
| 3:15–4:00   | Driver           | 3. Add your event tickets      | **Swimming finals, day 1**, then **Continue**                                                                                           | It's a demo list, labeled Demo. Continue is disabled until a ticket is picked, and says why.                                                                                                                                                                 |
| 4:00–5:00   | Driver           | 4. What are you into?          | The interest the demo controls named, plus one or two more, then **Show my day**                                                        | At most five picks, with a live count.                                                                                                                                                                                                                       |
| 5:00–7:00   | Narrator, Driver | 5. My Day                      | **You** tab, **Español**, back to **Mi día**. Then **Agregar parada** on the first suggestion                                           | Narrator: "We switch to Spanish here because the people this is for include visitors and shop owners who don't speak English." Leave-by updates with every change. Reasons are plain ("Family-owned"), and the extra walk is "about N min extra". No scores. |
| 7:00–8:00   | Narrator, Driver | 6. Mapa                        | **Mapa** tab. Tap a suggestion's marker, then its callout to add it, or **Agregar a la ruta** in the list. Then **Tú** tab, **English** | The dashed lines join stops in order.                                                                                                                                                                                                                        |
| 8:00–9:30   | Driver           | 7. Nearby alert                | **My Day** tab. Hold the title 2 seconds, **Jump to the alert**, wait                                                                   | The one celebration in the app: a light haptic and one burst of confetti. "Matches: {interest}" says why. With Reduce Motion on, the sheet appears with no motion and no confetti.                                                                           |
| 9:30–10:30  | Narrator, Driver | 8. Shop card                   | **See the shop**                                                                                                                        | Hours with "Open until…" or "Closes soon", the owner's pick only when the owner gave one, the price only when it's known, and the source line at the bottom. A missing photo is a plain placeholder, never a stock or generated image.                       |
| 10:30–12:00 | Lead             | Shop card, then back to My Day | **Add to my day** if it isn't added yet                                                                                                 | Close: what the pilot adds (live GPS, owners updating their own details, "I went" check-ins), then questions.                                                                                                                                                |

**The data line, for the Narrator on screen 8:** "Shop details come from public business records, OpenStreetMap and the City of Los Angeles business listings, filtered to independent local shops." Never say "verified", and never say the hours are guaranteed: the card itself says the info may be out of date.

## Pre-demo checklist

Do this 15 minutes before, on the phone you will use.

- [ ] Phone charged above 80 percent, charger in the room.
- [ ] Do Not Disturb on, so no notification covers the alert.
- [ ] Brightness at maximum and auto-lock off.
- [ ] Network for map tiles: the map needs a connection. Check the venue Wi-Fi, and have a phone hotspot ready.
- [ ] Expo Go open on the app, mirrored to the projector, text size at the default.
- [ ] Demo controls: hold the My Day title. Check the Script section names a shop (not "this walk has no alert") and note the interest to pick.
- [ ] **Reset to first launch.** The app is now on Welcome, in the phone's language.
- [ ] Phone language set to English, so the reset opens in English.
- [ ] Fallback video on the presenting laptop, opened and paused at 0:00.

## If the live demo fails

Record a screen video of the full flow, beat by beat as above, the day before. Use the phone's own screen recording with the demo controls, after a reset. If the app crashes, the map tiles don't load or the alert doesn't appear within a few seconds, the Lead says "Let me show you the recording" and the Driver plays the video from the matching beat. Don't debug on stage.
