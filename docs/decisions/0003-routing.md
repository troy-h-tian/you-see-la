# 0003 Walking routes, worked out once, with the keyless FOSSGIS router

Accepted for the MVP.

## Decision

The app makes no routing requests. `npm run routes:precompute` (`scripts/precompute-routes.ts`) asks a router once for every pair of corridor points that could be one leg of a plan (shops, venues and the K Line start points, pairs under 3 km apart) and writes `src/data/routes.json`. The app reads that file: My Day's leave-by time and the map use a route's real walking time and street path when the pair has one, and the straight-line estimate (`walkingMinutesExact`) otherwise. Ranking keeps the estimate, so the shop order doesn't depend on which pairs were routed.

We use the FOSSGIS foot router at `routing.openstreetmap.de/routed-foot`, because it routes on foot and needs no account or key.

## Options compared

Read on 2026-11-27.

| Option                                       | Account or key      | Walking                     | Usage terms                                                                                                                                     | Verdict                                                                                                                     |
| -------------------------------------------- | ------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| FOSSGIS OSRM (`routing.openstreetmap.de`)    | None                | Yes, a separate foot server | "Use a valid user agent", "One request per second max.", "No scraping, no heavy usage.", attribution to OpenStreetMap and a link to fix the map | **Chosen.** A one-time batch of a few hundred requests at one a second fits.                                                |
| OSRM demo server (`router.project-osrm.org`) | None                | Car only in practice        | No heavy use, a valid User-Agent, ODbL and OSRM attribution                                                                                     | A car route is the wrong time and path for walking.                                                                         |
| OpenRouteService free plan                   | Account and API key | Yes                         | Daily and per-minute quotas on the free plan (the plans page didn't load for us)                                                                | Works, but the key is one more secret to keep out of the repo, and the prompt prefers keyless. Fallback if FOSSGIS is down. |
| Hand-tracing on geojson.io                   | None                | Yes                         | None                                                                                                                                            | Last resort: slow and error-prone past a dozen legs.                                                                        |

## How the script stays within the policy

- One request at a time, at least 1.1 seconds apart.
- The User-Agent from `scripts/data/config.ts` names the project.
- Only pairs under 3 km (about 50 minutes on foot) are routed; longer legs never make a plan.
- Routes already in `routes.json` are kept, so a rerun after adding shops only asks for the new pairs.
- No key, so nothing secret goes anywhere.

## Consequences

- `routes.json` shipped empty in P11: the environment that built it couldn't reach `routing.openstreetmap.de`. Until someone runs `npm run routes:precompute` on an open network, every walk uses the estimate and the map draws dashed straight lines.
- Rerun the script after each shop import and commit `src/data/routes.json`. It records its source and date, and the map's note says when times come from routes.
- A route starts and ends at the exact points we sent, so the app can look it up; the street path in between comes from the router.
- The phone's own position is never sent to the router, so a leg that starts where the visitor stands uses the estimate; a leg from a picked station uses its route. That keeps location on the phone (docs/PRIVACY.md).
