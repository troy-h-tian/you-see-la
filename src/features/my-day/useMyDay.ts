// Everything My Day and Map show, worked out from the store, the demo session and the repositories.
import { useMemo } from 'react';
import {
  eventRepository,
  interestRepository,
  shopRepository,
  venueRepository,
} from '@/data/repository';
import { useLoaded } from '@/data/hooks';
import { leaveBy } from '@/domain/detour';
import { openStatusAt } from '@/domain/hours';
import { rankStops } from '@/domain/ranking';
import type {
  Interest,
  LA28Event,
  LatLng,
  RecommendedStop,
  Shop,
  Venue,
} from '@/domain/types';
import { useNow } from '@/location/session';
import {
  selectEventIds,
  selectInterests,
  selectPlan,
  useAppStore,
} from '@/state/store';
import { walkingRoutes } from './routes';
import { buildTimeline, type TimelineEntry } from './timeline';

/** How many recommendations "On your way" lists. */
export const SUGGESTION_LIMIT = 5;

export interface DayView {
  event: LA28Event;
  venue: Venue;
  origin: LatLng;
  /** Planned shops in visit order. */
  stops: Shop[];
  leaveBy: Date;
  timeline: TimelineEntry[];
  suggestions: RecommendedStop[];
  shopCount: number;
  allShopsClosed: boolean;
  shopsById: ReadonlyMap<string, Shop>;
  interests: Interest[];
}

export type MyDayState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'no-event' }
  | { status: 'ready'; view: DayView };

async function loadAll() {
  const [shops, events, venues, interests] = await Promise.all([
    shopRepository.getAll(),
    eventRepository.getAll(),
    venueRepository.getAll(),
    interestRepository.getAll(),
  ]);
  return { shops, events, venues, interests };
}

export function useMyDay(): MyDayState {
  const loaded = useLoaded(loadAll, []);
  const plan = useAppStore(selectPlan);
  const chosen = useAppStore(selectInterests);
  const eventIds = useAppStore(selectEventIds);
  const now = useNow();

  return useMemo((): MyDayState => {
    if (loaded.status === 'loading') return { status: 'loading' };
    if (loaded.status === 'error') return { status: 'error' };
    const { shops, events, venues, interests } = loaded.data;
    const eventId = plan?.eventId ?? eventIds[0];
    const event = events.find((candidate) => candidate.id === eventId);
    const venue = venues.find((candidate) => candidate.id === event?.venueId);
    if (!plan || !event || !venue) return { status: 'no-event' };

    const byId = new Map(shops.map((shop) => [shop.id, shop]));
    const stops = plan.stops.flatMap((stop) => {
      const shop = byId.get(stop.shopId);
      return shop ? [shop] : [];
    });
    const context = {
      interests: chosen,
      origin: plan.origin,
      plannedShops: stops,
      event,
      venue,
      now,
    };
    return {
      status: 'ready',
      view: {
        event,
        venue,
        origin: plan.origin,
        stops,
        leaveBy: leaveBy({
          origin: plan.origin,
          stops: stops.map((shop) => shop.location),
          destination: venue.location,
          startsAt: new Date(event.startsAt),
          walk: walkingRoutes.minutes,
        }),
        timeline: buildTimeline({
          now,
          origin: plan.origin,
          stops,
          venue,
          event,
          walk: walkingRoutes.minutes,
        }),
        suggestions: rankStops(shops, context).slice(0, SUGGESTION_LIMIT),
        shopCount: shops.length,
        allShopsClosed:
          shops.length > 0 &&
          shops.every((shop) => openStatusAt(shop.hours, now) === 'closed'),
        shopsById: byId,
        interests,
      },
    };
  }, [loaded, plan, chosen, eventIds, now]);
}
