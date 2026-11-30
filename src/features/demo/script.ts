// The live demo's script: where the walk goes, which shop alerts on the way, and the clock presets.
// Everything is picked from the shop data, so the demo uses real records, never invented ones.
import { alertConfig } from '@/domain/alerts';
import { detourMinutes } from '@/domain/detour';
import { distanceMeters, walkingMinutesExact } from '@/domain/geo';
import { openStatusAt } from '@/domain/hours';
import { rankStops, type RankContext } from '@/domain/ranking';
import type { Interest, InterestId, LatLng, Shop } from '@/domain/types';
import { START_AREAS } from '@/location/areas';
import type { PathPoint } from '@/location/simulated';

export const DEMO_EVENT_ID = 'swimming-finals-2028-07-22';
export const DEMO_START = new Date('2028-07-22T12:00:00-07:00');
export const DEMO_ORIGIN = START_AREAS[0]!.location;
const DEMO_ALERT_SHOP = 'black-lantern-books-n12875899101';
const SCRIPTED_INTERESTS = ['bakeries-sweets', 'local-eats', 'books'] as const;

/** Spacing of walk steps. Under the alert radius, so a step can't jump past the alert shop. */
export const STEP_METERS = alertConfig.radiusMeters - 20;

/** Clock presets in the demo panel: noon, 3 PM and 5 PM on the demo day, Los Angeles time. */
export const CLOCK_PRESETS: readonly Date[] = [0, 3, 5].map(
  (hours) => new Date(DEMO_START.getTime() + hours * 3_600_000),
);

/** How long the title is held to open the demo controls. */
export const HOLD_TO_OPEN_MS = 2000;

/** Pause between the controls closing and the walk's next step, so the audience sees the screen first. */
export const STEP_PAUSE_MS = 300;

export interface DemoScript {
  /** The shop the walk passes, or null when no shop with hours is open on the way. */
  alertShop: Shop | null;
  path: PathPoint[];
  /** The last step before the alert shop is in range, or null without an alert shop. */
  beforeAlertStep: number | null;
}

/**
 * The alert shop: hours listed (so the demo shows the full card), open at the demo start,
 * and the least extra walking on the way to the venue. Ties go to the lower id.
 */
export function pickAlertShop(
  shops: readonly Shop[],
  origin: LatLng,
  venue: LatLng,
  at: Date,
): Shop | null {
  const candidates = shops
    .filter((shop) => shop.hours && openStatusAt(shop.hours, at) === 'open')
    .map((shop) => ({
      shop,
      extra: detourMinutes(origin, venue, shop.location),
    }))
    .sort((a, b) => a.extra - b.extra || a.shop.id.localeCompare(b.shop.id));
  return candidates[0]?.shop ?? null;
}

/** Evenly spaced steps along each leg, timed at walking pace. */
export function walkPath(stops: readonly LatLng[]): PathPoint[] {
  const path: PathPoint[] = [{ position: stops[0]!, offsetSeconds: 0 }];
  let seconds = 0;
  for (let leg = 1; leg < stops.length; leg += 1) {
    const from = stops[leg - 1]!;
    const to = stops[leg]!;
    const steps = Math.max(
      1,
      Math.ceil(distanceMeters(from, to) / STEP_METERS),
    );
    const stepSeconds = (walkingMinutesExact(from, to) * 60) / steps;
    for (let step = 1; step <= steps; step += 1) {
      seconds += stepSeconds;
      path.push({
        position: {
          lat: from.lat + ((to.lat - from.lat) * step) / steps,
          lng: from.lng + ((to.lng - from.lng) * step) / steps,
        },
        offsetSeconds: Math.round(seconds),
      });
    }
  }
  return path;
}

export function demoScript(
  shops: readonly Shop[],
  origin: LatLng,
  venue: LatLng,
  at: Date,
): DemoScript {
  const preferred = shops.find(
    (shop) =>
      shop.id === DEMO_ALERT_SHOP &&
      shop.hours &&
      openStatusAt(shop.hours, at) === 'open',
  );
  const alertShop = preferred ?? pickAlertShop(shops, origin, venue, at);
  const path = walkPath(
    alertShop ? [origin, alertShop.location, venue] : [origin, venue],
  );
  if (!alertShop) return { alertShop, path, beforeAlertStep: null };
  const inRange = path.findIndex(
    (point) =>
      distanceMeters(point.position, alertShop.location) <=
      alertConfig.radiusMeters,
  );
  return { alertShop, path, beforeAlertStep: Math.max(0, inRange - 1) };
}

/** How many interests the demo visitor has: enough to fill My Day, under the five-pick limit. */
export const DEMO_VISITOR_INTERESTS = 3;

export interface DemoVisitor {
  interests: InterestId[];
  /** A shop already in the plan, so My Day opens with a stop on the timeline. Never the alert shop. */
  stop: Shop | null;
}

/**
 * A visitor as if onboarding had just finished: the interest that makes the alert shop alert,
 * then the interests with the most shops, and the best-ranked other shop already added.
 * The stop prefers a different interest from the first, so My Day shows more than one kind of shop.
 */
export function demoVisitor(
  shops: readonly Shop[],
  interests: readonly Interest[],
  alertShop: Shop | null,
  context: Omit<RankContext, 'interests' | 'plannedShops'>,
): DemoVisitor {
  const shopCount = (id: InterestId) =>
    shops.filter((shop) => shop.interests.includes(id)).length;
  const first = interests.find((interest) =>
    alertShop?.interests.includes(interest.id),
  );
  const rest = interests
    .filter((interest) => interest !== first && shopCount(interest.id) > 0)
    .sort((a, b) => shopCount(b.id) - shopCount(a.id));
  const picked =
    alertShop?.id === DEMO_ALERT_SHOP
      ? SCRIPTED_INTERESTS.filter((id) =>
          interests.some((interest) => interest.id === id),
        )
      : [...(first ? [first] : []), ...rest]
          .slice(0, DEMO_VISITOR_INTERESTS)
          .map((interest) => interest.id);
  const ranked = rankStops(shops, {
    ...context,
    interests: picked,
    plannedShops: [],
  }).filter((stop) => stop.shop.id !== alertShop?.id);
  const stop =
    ranked.find(
      (candidate) => !candidate.shop.interests.includes(picked[0]!),
    ) ?? ranked[0];
  return { interests: picked, stop: stop?.shop ?? null };
}
