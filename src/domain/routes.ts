// Walking routes worked out ahead of time (src/data/routes.json). A pair of points with a route
// uses its real walking time and path; any other pair falls back to the straight-line estimate.
import { walkingMinutesExact } from './geo';
import type { LatLng } from './types';

export type WalkMinutes = (a: LatLng, b: LatLng) => number;

export interface WalkingRoute {
  from: LatLng;
  to: LatLng;
  minutes: number;
  /** The path along the streets, from `from` to `to`. */
  path: readonly LatLng[];
}

export interface RouteIndex {
  /** Walking minutes between two points, from a route when there is one. */
  minutes: WalkMinutes;
  /** The street path between two points, or null when there's no route for them. */
  path(a: LatLng, b: LatLng): readonly LatLng[] | null;
}

/** Points are matched to five decimals (about a meter), the precision routes.json stores. */
const key = (point: LatLng) =>
  `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;

export function createRouteIndex(routes: readonly WalkingRoute[]): RouteIndex {
  const byPair = new Map<string, WalkingRoute>();
  for (const route of routes)
    byPair.set(`${key(route.from)}|${key(route.to)}`, route);

  const find = (a: LatLng, b: LatLng) => {
    const forward = byPair.get(`${key(a)}|${key(b)}`);
    if (forward) return { route: forward, reversed: false };
    const backward = byPair.get(`${key(b)}|${key(a)}`);
    return backward ? { route: backward, reversed: true } : null;
  };

  return {
    minutes(a, b) {
      return find(a, b)?.route.minutes ?? walkingMinutesExact(a, b);
    },
    path(a, b) {
      const found = find(a, b);
      if (!found) return null;
      return found.reversed
        ? [...found.route.path].reverse()
        : found.route.path;
    },
  };
}
