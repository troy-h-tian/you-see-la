# You See LA

An Expo Go app that helps LA28 visitors add a stop at a local business on the way to their event.

## Team access

Keep the GitHub repository private. Under **Settings → Collaborators**, invite each teammate by email. For a personal repository, GitHub gives collaborators write access after accepting. For an organization repository, choose the repository role agreed by the team. Admin is the role that includes full repository settings access.

## Run it

Use Node.js 22.13 or newer and Expo Go for Expo SDK 58.

```sh
npm ci
npm start
```

Open the QR code with Expo Go on Android or the Camera app on iOS. For the route smoke test, step through Welcome, LA28 nearby, Tickets, and Interests. In the tabs, open My Day, Map, and You, then follow You to the placeholder Shop route. In development, open `/dev/ui` to check the gallery route.

## Prompt waves

P0 establishes the app and workflow. P1–P4 fill design, data, domain and state, and localization. P5–P7 use those foundations for onboarding, My Day and Map, and alerts and shop details. P8 prepares the demo. P9 records user tests. Each prompt declares its prerequisites with `--needs`.

Coding agents read `AGENTS.md`. Claude Code imports it through `CLAUDE.md`.

## Main branch protection

Require a pull request before merging, with zero required approvals. Require the `check` CI job and require the branch to be up to date. Disable force pushes and deletions. Apply the restrictions to administrators as well. If the repository plan doesn't support server-side protection, use `npm run task:finish` for every merge. It rebases on main, verifies the PR head passed CI, checks for movement on main, and merges the verified SHA. A local script cannot enforce GitHub settings against direct pushes or eliminate the race between its final base check and the server-side merge.
