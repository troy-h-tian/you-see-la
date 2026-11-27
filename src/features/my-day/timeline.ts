// The My Day timeline, worked out from the plan with the same walking and dwell rules as leaveBy.
import { leaveBy, planConfig, routeMinutes } from '@/domain/detour';
import { walkingMinutesExact } from '@/domain/geo';
import type { WalkMinutes } from '@/domain/routes';
import type { LA28Event, LatLng, Shop, Venue } from '@/domain/types';

export type TimelineEntry =
  | { kind: 'now'; at: Date }
  | { kind: 'leave'; at: Date; late: boolean }
  | { kind: 'stop'; shop: Shop; at: Date; minutesThere: number }
  | { kind: 'arrive'; at: Date; late: boolean }
  | { kind: 'event'; at: Date };

export interface TimelineInput {
  now: Date;
  origin: LatLng;
  /** Planned shops in visit order. */
  stops: readonly Shop[];
  venue: Venue;
  event: LA28Event;
  /** Walking minutes between two points; defaults to the straight-line estimate. */
  walk?: WalkMinutes;
}

const MINUTE = 60_000;

/**
 * Now, leave by, each stop, arriving at the venue and the event start.
 * When leave-by has already passed, the visitor leaves now and the arrival moves later to match.
 */
export function buildTimeline(input: TimelineInput): TimelineEntry[] {
  const { now, origin, stops, venue, event } = input;
  const walk = input.walk ?? walkingMinutesExact;
  const startsAt = new Date(event.startsAt);
  const locations = stops.map((shop) => shop.location);
  const planned = leaveBy({
    origin,
    stops: locations,
    destination: venue.location,
    startsAt,
    walk,
  });
  const late = planned.getTime() < now.getTime();
  const departure = late ? now : planned;

  const entries: TimelineEntry[] = late ? [] : [{ kind: 'now', at: now }];
  entries.push({ kind: 'leave', at: departure, late });

  let elapsed = 0;
  let previous = origin;
  stops.forEach((shop, index) => {
    elapsed += walk(previous, shop.location);
    entries.push({
      kind: 'stop',
      shop,
      at: new Date(
        departure.getTime() +
          (Math.ceil(elapsed) + index * planConfig.dwellMinutes) * MINUTE,
      ),
      minutesThere: planConfig.dwellMinutes,
    });
    previous = shop.location;
  });

  const totalMinutes =
    routeMinutes(origin, locations, venue.location, walk) +
    planConfig.dwellMinutes * stops.length;
  entries.push({
    kind: 'arrive',
    at: new Date(departure.getTime() + totalMinutes * MINUTE),
    late,
  });
  entries.push({ kind: 'event', at: startsAt });
  return entries;
}
