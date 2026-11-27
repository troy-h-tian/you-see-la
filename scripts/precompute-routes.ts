// npm run routes:precompute: walking routes between the corridor shops, the venues and the K Line
// start points, written to src/data/routes.json so the app makes no routing requests.
// Uses the FOSSGIS foot router (docs/decisions/0003-routing.md): no account or key, at most one
// request a second, a descriptive User-Agent. Routes already in routes.json are kept, so a rerun
// only asks for new pairs.
import { readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { shopSchema, venueSchema } from '../src/data/schema';
import { distanceMeters } from '../src/domain/geo';
import type { LatLng } from '../src/domain/types';
import {
  routesFileSchema,
  type RoutesFile,
} from '../src/features/my-day/routes';
import { START_AREAS } from '../src/location/areas';
import { USER_AGENT } from './data/config';

/** OSRM ignores the profile name in the path; the routed-foot server always routes on foot. */
export const ROUTER_URL =
  'https://routing.openstreetmap.de/routed-foot/route/v1/driving';
export const ROUTES_SOURCE =
  'FOSSGIS routing (OSRM), © OpenStreetMap contributors';
/** The FOSSGIS policy allows one request a second. */
export const MIN_GAP_MS = 1100;
/** Pairs farther apart than this are never one leg of a plan, so they aren't routed. */
export const MAX_PAIR_METERS = 3000;

type Route = RoutesFile['routes'][number];
type Point = [number, number];

const round5 = (value: number) => Math.round(value * 1e5) / 1e5;
const toPoint = (location: LatLng): Point => [
  round5(location.lat),
  round5(location.lng),
];
const pointKey = ([lat, lng]: Point) => `${lat.toFixed(5)},${lng.toFixed(5)}`;
const pairKey = (a: Point, b: Point) =>
  [pointKey(a), pointKey(b)].sort().join('|');

/** Every unordered pair of distinct points closer than MAX_PAIR_METERS. */
export function routePairs(locations: readonly LatLng[]): [Point, Point][] {
  const points = [
    ...new Map(
      locations.map((l) => [pointKey(toPoint(l)), toPoint(l)]),
    ).values(),
  ];
  const pairs: [Point, Point][] = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i]!;
      const b = points[j]!;
      const meters = distanceMeters(
        { lat: a[0], lng: a[1] },
        { lat: b[0], lng: b[1] },
      );
      if (meters <= MAX_PAIR_METERS) pairs.push([a, b]);
    }
  }
  return pairs;
}

const osrmResponseSchema = z.object({
  code: z.string(),
  routes: z
    .array(
      z.object({
        duration: z.number(),
        distance: z.number(),
        geometry: z.object({
          coordinates: z.array(z.tuple([z.number(), z.number()])),
        }),
      }),
    )
    .optional(),
});

export function routeUrl(from: Point, to: Point): string {
  const coords = `${from[1]},${from[0]};${to[1]},${to[0]}`;
  return `${ROUTER_URL}/${coords}?overview=simplified&geometries=geojson&alternatives=false&steps=false`;
}

export async function fetchRoute(
  from: Point,
  to: Point,
  fetchImpl: typeof fetch = fetch,
): Promise<Route | null> {
  const response = await fetchImpl(routeUrl(from, to), {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok)
    throw new Error(
      `router returned ${response.status} ${response.statusText}`,
    );
  const body = osrmResponseSchema.parse(await response.json());
  const best = body.code === 'Ok' ? body.routes?.[0] : undefined;
  if (!best) return null;
  // The router snaps each end to the nearest path; the app looks routes up by the points we sent.
  const path: Point[] = best.geometry.coordinates.map(([lng, lat]) => [
    round5(lat),
    round5(lng),
  ]);
  return {
    from,
    to,
    seconds: Math.round(best.duration),
    meters: Math.round(best.distance),
    path: [from, ...path, to],
  };
}

export interface PrecomputeOptions {
  locations: readonly LatLng[];
  existing: RoutesFile;
  today: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  log?: (line: string) => void;
}

export async function precomputeRoutes({
  locations,
  existing,
  today,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log = () => {},
}: PrecomputeOptions): Promise<RoutesFile> {
  const pairs = routePairs(locations);
  const wanted = new Set(pairs.map(([a, b]) => pairKey(a, b)));
  const kept = existing.routes.filter((route) =>
    wanted.has(pairKey(route.from, route.to)),
  );
  const have = new Set(kept.map((route) => pairKey(route.from, route.to)));
  const missing = pairs.filter(([a, b]) => !have.has(pairKey(a, b)));
  log(
    `${pairs.length} pairs: ${kept.length} already routed, ${missing.length} to ask for`,
  );

  const routes = [...kept];
  for (const [index, [a, b]] of missing.entries()) {
    if (index > 0) await sleep(MIN_GAP_MS);
    const route = await fetchRoute(a, b, fetchImpl);
    if (route) routes.push(route);
    else log(`no walking route between ${pointKey(a)} and ${pointKey(b)}`);
  }
  routes.sort((x, y) =>
    pairKey(x.from, x.to).localeCompare(pairKey(y.from, y.to)),
  );
  return {
    source: routes.length > 0 ? ROUTES_SOURCE : null,
    generatedOn: missing.length > 0 ? today : existing.generatedOn,
    routes,
  };
}

/** The shops in the bundle, the venues and the start points. */
export function corridorLocations(read: (path: string) => unknown): LatLng[] {
  const shops = z.array(shopSchema).parse(read('src/data/shops.json'));
  const venues = z.array(venueSchema).parse(read('src/data/venues.json'));
  return [
    ...shops.map((shop) => shop.location),
    ...venues.map((venue) => venue.location),
    ...START_AREAS.map((area) => area.location),
  ];
}

if (process.argv[1]?.endsWith('precompute-routes.ts')) {
  const read = (path: string): unknown =>
    JSON.parse(readFileSync(path, 'utf8'));
  const out = 'src/data/routes.json';
  precomputeRoutes({
    locations: corridorLocations(read),
    existing: routesFileSchema.parse(read(out)),
    today: new Date().toISOString().slice(0, 10),
    log: (line) => console.log(`precompute-routes: ${line}`),
  })
    .then((file) => {
      writeFileSync(out, `${JSON.stringify(file)}\n`);
      console.log(
        `precompute-routes: wrote ${file.routes.length} routes to ${out}`,
      );
    })
    .catch((error: unknown) => {
      console.error(`precompute-routes failed: ${(error as Error).message}`);
      process.exit(1);
    });
}
