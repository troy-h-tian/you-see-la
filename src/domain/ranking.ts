import { bestInsertion, planConfig } from './detour';
import { walkingMinutesExact } from './geo';
import { openStatusAt } from './hours';
import type {
  InterestId,
  LA28Event,
  LatLng,
  ReasonCode,
  RecommendedStop,
  Shop,
  Venue,
} from './types';

/**
 * Ranking weights. Only this module reads communityBoost.
 * The boost is small by design: its maximum (boostWeight) is worth less than one interest match,
 * and it only counts for a shop that already matches an interest or a quality tag.
 */
export const rankingConfig = {
  interestMatch: 1,
  qualityTag: 0.5,
  boostWeight: 0.4,
  detourPenaltyPerMinute: 0.05,
  /** Subtracted when a shop's hours aren't listed, so a shop known to be open ranks above an equal one. */
  unknownHoursPenalty: 0.25,
  /** Shops that add more walking than this are left out. */
  maxDetourMinutes: 15,
} as const;

export interface RankContext {
  /** The visitor's chosen interests. */
  interests: readonly InterestId[];
  /** Where the route starts. */
  origin: LatLng;
  /** Shops already in the plan, in visit order. */
  plannedShops: readonly Shop[];
  event: LA28Event;
  venue: Venue;
  now: Date;
}

/**
 * Minutes from leaving the origin until reaching the stop at `position` in `route`,
 * walking each leg and spending the dwell time at every earlier stop.
 */
function minutesUntil(
  origin: LatLng,
  route: readonly LatLng[],
  position: number,
): number {
  const points = [origin, ...route];
  let minutes = 0;
  for (let index = 1; index <= position + 1; index += 1) {
    minutes += walkingMinutesExact(points[index - 1]!, points[index]!);
    if (index <= position) minutes += planConfig.dwellMinutes;
  }
  return minutes;
}

export function rankStops(
  shops: readonly Shop[],
  context: RankContext,
): RecommendedStop[] {
  const planned = new Set(context.plannedShops.map((shop) => shop.id));
  const stops = context.plannedShops.map((shop) => shop.location);
  const destination = context.venue.location;
  const latestArrival =
    new Date(context.event.startsAt).getTime() -
    planConfig.arriveEarlyMinutes * 60_000;
  const results: RecommendedStop[] = [];

  for (const shop of shops) {
    if (planned.has(shop.id)) continue;
    const matched = shop.interests.filter((id) =>
      context.interests.includes(id),
    );
    // Only shown when it matches the visitor or has a quality tag: the boost alone never puts a shop on screen.
    if (matched.length === 0 && shop.tags.length === 0) continue;

    const insertion = bestInsertion(
      context.origin,
      destination,
      stops,
      shop.location,
    );
    if (insertion.addedMinutes > rankingConfig.maxDetourMinutes) continue;

    const route = [
      ...stops.slice(0, insertion.position),
      shop.location,
      ...stops.slice(insertion.position),
    ];
    const arrival = new Date(
      context.now.getTime() +
        minutesUntil(context.origin, route, insertion.position) * 60_000,
    );
    const status = openStatusAt(shop.hours, arrival);
    if (status === 'closed') continue;

    const venueArrival =
      context.now.getTime() +
      minutesUntil(context.origin, [...route, destination], route.length) *
        60_000;
    if (venueArrival > latestArrival) continue;

    const score =
      matched.length * rankingConfig.interestMatch +
      shop.tags.length * rankingConfig.qualityTag +
      shop.communityBoost * rankingConfig.boostWeight -
      insertion.addedMinutes * rankingConfig.detourPenaltyPerMinute -
      (status === 'unknown' ? rankingConfig.unknownHoursPenalty : 0);

    const reasons: ReasonCode[] = [
      ...(matched.length > 0 ? (['matches-interest'] as const) : []),
      ...shop.tags,
    ];
    results.push({
      shop,
      detourMinutes: insertion.addedMinutes,
      score,
      reasons,
    });
  }

  return results.sort(
    (a, b) => b.score - a.score || a.shop.id.localeCompare(b.shop.id),
  );
}
