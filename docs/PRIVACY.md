# Privacy

What You See LA collects, where it lives and how long it's kept. The rule from the team's data-protection doc: **precise location stays on the phone, is never stored beyond the session, and is never sent to any server.** Anything in the app that would break this rule is a bug.

## Location

- **When it's read:** only after the visitor taps "Use my location" and the phone's permission prompt says yes. We ask for foreground permission only, so the app reads location only while it's open on screen.
- **What it's used for:** distances on My Day and the map, the nearby alert, and whether "I went" is enabled (within 150 m of the shop). All of this is worked out on the phone.
- **Where it lives:** in memory while the app runs. It isn't written to the phone's storage, and it's gone when the app closes.
- **What leaves the phone:** nothing. No request the app makes carries a coordinate; `tests/privacyFlow.test.tsx` runs the whole flow and fails if one does. Walking routes are worked out ahead of time and shipped inside the app (docs/decisions/0003-routing.md), so there are no routing requests.
- **Saying no:** the visitor picks their K Line station instead. That choice lives in memory for the session only, like the rest of the app's state.
- **Directions:** the Directions button opens the phone's maps app with the shop's address point. The maps app may then use the visitor's location under its own privacy policy.

### Alerts only while the app is open

The nearby alert works only while You See LA is open on screen. Alerts in the background, or with the phone locked, would need background location permission, which Expo Go doesn't offer. It would take our own native build, and on iPhone that needs a paid Apple Developer account. We have no budget, so the MVP doesn't do it, and the app never asks for background location.

## Check-ins ("I went")

- **What's sent:** the shop's id and a one-day install hash, to our Supabase project's `record_checkin` function. No location, no name, no account, no device id.
- **The install hash:** on first use the phone makes a random install id and keeps it in the app's storage on the phone. It is never sent. Each check-in sends the SHA-256 hash of that id and the Los Angeles date, so check-ins from one phone on one day look the same (one per shop per day) and can't be linked across days without the phone itself.
- **Where it lives:** the `checkins` table, with the shop, the day and the hash. The app's public key can't read it.
- **How long:** kept until the pilot report is written, then deleted by the team.
- Like any web request, the request reaches Supabase from the phone's network address. Supabase's own logs and privacy policy cover that; we store no address.

## Shop data on the phone

The app downloads the public list of shops, events and venues and keeps the last good copy in the app's storage on the phone, so it works offline. It holds no personal data.

## What we don't collect

No accounts, no names, emails or phone numbers from visitors, no advertising ids, no third-party analytics or crash trackers, and no contacts, photos or microphone. Anonymous usage counts come in P13 and will be listed here when they do.

## Services involved

- **Supabase** (Free plan) hosts the shop data and the check-ins.
- **Expo Go** runs the app during the pilot. It is Expo's app, under Expo's privacy policy.
- **Apple and Google** provide the phone's location service, under their own policies.
