# You See LA: working rules for coding agents (Claude Code and Codex)

Read docs/PRODUCT.md and docs/CONVENTIONS.md before changing anything. If a task conflicts with them, follow PRODUCT.md and note the conflict in the PR.

## How we work
- Work autonomously. Never stop to ask questions or wait for approval. When something is unclear, choose what best fits PRODUCT.md and this file, and log it with a one-line reason under "Decisions I made" in the PR.
- Work on the current branch by default. Create a task branch or PR only when the user asks for one. Stay inside the files the task lists; if you truly must touch another file, keep the change minimal and mention it when reporting the work.
- Small commits whose messages say why.
- Run `npm run check` before saying you're done, and paste the output. Never say a check passed without running it.
- Add a dependency only when it clearly earns its place, and give a one-line reason for it in the PR.
- Zero budget: only free tools and free tiers. Never add a service, API or package that needs a credit card, a paid plan or paid API usage. If you're unsure whether something is free, don't use it.
- The app must keep running in Expo Go. Don't add native modules Expo Go doesn't include.

## Git workflow
For local work, stay on the current branch and run `npm run check` before reporting completion. Use the publishing workflow below only when requested.

### Task branches and PRs
Start: `npm run task:start -- <P#> <branch> --needs <P#,...>`
1. Stop if the working tree has uncommitted or untracked changes.
2. `git fetch origin --prune`, check out main, `git pull --ff-only origin main`. If it can't fast-forward, stop: never reset, rebase or force main.
3. For each prompt in --needs, confirm origin/main has a commit whose subject starts with "[P#]". If one is missing, stop and name it.
4. Create <branch> from main. If it already exists (a rerun), check it out and rebase it onto main instead. Startup does not install dependencies or run checks; install dependencies as needed after switching to the task branch.

While working
- Commit messages start with "[P#] ". Small commits.
- Stage specific paths (`git add <paths>`), never `git add -A` or `.`; check `git status` before each commit.
- Never commit secrets, .env files, node_modules, build output or raw data you weren't asked to commit.
- Never push to main, never force-push main, never rewrite history that's already on main.

Finish: `npm run task:finish -- <P#>`
1. `npm run check` passes locally and the tree is clean.
2. `git fetch origin` and `git rebase origin/main`. Resolve conflicts by keeping the intent of both sides:
   - package-lock.json: take main's version, then `npm install` to re-add your dependencies.
   - package.json scripts, locale JSON, config lists: merge the keys from both sides.
   - Never resolve a conflict by deleting another prompt's work. If a conflict in a file outside your allowed list isn't mechanical, `git rebase --abort`, stop and report.
3. After the rebase: `npm ci && npm run check` again.
4. `git push --force-with-lease origin <branch>` (your own branch only).
5. Open the PR titled "[P#] <summary>", or update the existing one. `gh pr checks --watch`. If CI fails, fix, commit, push, and watch again.
6. Merge with `gh pr merge --squash --delete-branch --match-head-commit <sha CI passed on>`, so only the tested commit is merged. If GitHub refuses because main moved, go back to step 2.
7. After the merge: check out main, `git pull --ff-only`, `npm ci && npm run check`. If main is now failing, immediately open `fix/<P#>-post-merge`, fix it, and merge it through these same steps.
8. If the prompt asks for a tag, create it on the merged main commit and `git push origin <tag>`.

## Quality bar: this app must not look or read as AI-generated
Design
- Every color, font size, radius, space and duration comes from src/design/tokens.ts. No raw hex values or magic numbers in app/ or src/features/.
- No gradients, glassmorphism, stacked shadows, or emoji used as icons. One accent color. Icons from one icon set only.
- Real photos of real shops, used with permission. Never AI-generated images of places or people, and never photos scraped from Google, Yelp or any other site. No photo → the neutral placeholder component.
- The nearby-alert confetti is the app's one celebratory moment. Nothing else bounces, sparkles or pulses. Respect Reduce Motion.
Copy
- All user-facing text lives in src/i18n/locales. No string literals in JSX.
- Copy follows the voice guide in docs/COPY.md. You write the final copy for the screens you build. "[DRAFT]" marks only placeholder keys for screens no prompt has built yet; P8 removes every one before the freeze.
- Banned words in UI copy: discover, unlock, seamless, elevate, curated, hidden gem, vibrant, journey, amazing, "explore" as a button label. No exclamation marks except in the nearby alert.
Data
- Never invent businesses, owners, quotes, hours, prices or reviews. Shop data comes only from the open-data import (OpenStreetMap, LA City business listings) or from the team, through docs/DATA.md. A missing field stays null; never fill it with a guess. Google Maps/Places and Yelp are off-limits: no API, no scraping.
- The app credits its data sources ("© OpenStreetMap contributors") wherever shop details are shown.
- Test fixtures live in src/data/__fixtures__ and are obviously fake ("Fixture Records Co.").
- communityBoost is internal. Only the import, the seed scripts and the database's base score may handle it; no app code, screen, log or copy may read or show it.
Code
- TypeScript strict. No `any`. No `@ts-ignore`/`@ts-expect-error` without a comment saying why.
- No speculative abstractions, unused exports, commented-out code, or comments that restate the code.
- Pure logic goes in src/domain with unit tests. Components stay thin.
- Accessibility: every pressable has an accessibilityRole and accessibilityLabel; text scales with the system font size; touch targets are at least 44pt.

## Commands
- `npm ci` installs locked dependencies.
- `npm start` starts Expo for Expo Go.
- `npm run typecheck`, `npm run lint`, `npm run format`, and `npm test` run individual tools.
- `npm run check` runs type checking, lint, and tests in order.
- `npm run test:git` exercises the task scripts against a local bare repository.
- `npm run task:start -- <P#> <branch> --needs <P#,...>` starts a prompt.
- `npm run task:finish -- <P#>` checks, publishes, and merges a prompt.
