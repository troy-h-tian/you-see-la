import { walkingMinutesExact } from './geo';
import type { WalkMinutes } from './routes';
import type { LatLng } from './types';

export const planConfig = {
  /** Minutes the visitor is assumed to spend at each stop. */
  dwellMinutes: 20,
  /** Minutes before an event's start the visitor should arrive at the venue. */
  arriveEarlyMinutes: 30,
} as const;

/** Rounds a sum of estimates up to whole minutes once, ignoring differences under a hundredth of a minute. */
function roundUp(minutes: number): number {
  return Math.max(0, Math.ceil(minutes - 0.01));
}

function routeMinutesExact(
  points: readonly LatLng[],
  walk: WalkMinutes,
): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    total += walk(points[index - 1]!, points[index]!);
  }
  return total;
}

/**
 * Walking minutes along origin → stops → destination, rounded up once. `walk` defaults to the
 * straight-line estimate; pass a route index's minutes to use real walking times.
 */
export function routeMinutes(
  origin: LatLng,
  stops: readonly LatLng[],
  destination: LatLng,
  walk: WalkMinutes = walkingMinutesExact,
): number {
  return roundUp(routeMinutesExact([origin, ...stops, destination], walk));
}

/**
 * Extra walking for one stop: walk(origin→stop) + walk(stop→destination) − walk(origin→destination).
 * Computed on unrounded times and rounded up once, so a stop on the straight line costs 0.
 */
export function detourMinutes(
  origin: LatLng,
  destination: LatLng,
  stop: LatLng,
): number {
  return roundUp(
    walkingMinutesExact(origin, stop) +
      walkingMinutesExact(stop, destination) -
      walkingMinutesExact(origin, destination),
  );
}

export interface Insertion {
  /** Index in the stop list where the new stop goes (0 is first). */
  position: number;
  /** Walking minutes the new stop adds to the whole route. */
  addedMinutes: number;
}

/** The position for a new stop that adds the least walking. Ties go to the earliest position. */
export function bestInsertion(
  origin: LatLng,
  destination: LatLng,
  stops: readonly LatLng[],
  candidate: LatLng,
): Insertion {
  const points = [origin, ...stops, destination];
  let best = { position: 0, extra: Infinity };
  for (let position = 0; position <= stops.length; position += 1) {
    const before = points[position]!;
    const after = points[position + 1]!;
    const extra =
      walkingMinutesExact(before, candidate) +
      walkingMinutesExact(candidate, after) -
      walkingMinutesExact(before, after);
    if (extra < best.extra - 1e-9) best = { position, extra };
  }
  return { position: best.position, addedMinutes: roundUp(best.extra) };
}

/**
 * The latest time to leave the origin and still reach the venue `arriveEarlyMinutes` before the event,
 * walking the route and spending `dwellMinutes` at each stop.
 */
export function leaveBy(input: {
  origin: LatLng;
  stops: readonly LatLng[];
  destination: LatLng;
  startsAt: Date;
  walk?: WalkMinutes;
}): Date {
  const minutes =
    planConfig.arriveEarlyMinutes +
    routeMinutes(input.origin, input.stops, input.destination, input.walk) +
    planConfig.dwellMinutes * input.stops.length;
  return new Date(input.startsAt.getTime() - minutes * 60_000);
}
