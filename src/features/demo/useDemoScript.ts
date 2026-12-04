import { useEffect, useMemo } from 'react';
import { useLoaded } from '@/data/hooks';
import {
  eventRepository,
  interestRepository,
  shopRepository,
  venueRepository,
} from '@/data/repository';
import { noonInLosAngeles } from '@/domain/hours';
import type { Interest, LA28Event, Shop, Venue } from '@/domain/types';
import { DEMO_ORIGIN, demoLocation } from '@/location/session';
import {
  DEMO_EVENT_ID,
  demoScript,
  demoVisitor,
  type DemoScript,
  type DemoVisitor,
} from './script';

async function loadAll() {
  const [shops, events, venues, interests] = await Promise.all([
    shopRepository.getAll(),
    eventRepository.getAll(),
    venueRepository.getAll(),
    interestRepository.getAll(),
  ]);
  return { shops, events, venues, interests };
}

export interface LoadedScript extends DemoScript {
  /** The interest to pick in onboarding so the alert shop matches, or null without an alert shop. */
  interest: Interest | null;
  /** A ready-made visitor for the event, for skipping onboarding. */
  visitor: DemoVisitor & { event: LA28Event; venue: Venue };
}

/** The walk that is on the simulated location source now, so opening the controls doesn't restart it. */
let appliedKey: string | null = null;

/**
 * Loads the rehearsal event and applies its scripted path once.
 */
export function useDemoScript(): LoadedScript | null {
  const loaded = useLoaded(loadAll, []);
  const script = useMemo(
    () => (loaded.status === 'ready' ? build(loaded.data) : null),
    [loaded],
  );

  useEffect(() => {
    if (!script || script.key === appliedKey) return;
    demoLocation.setPath(script.path);
    appliedKey = script.key;
  }, [script]);

  return script;
}

function build(
  data: Awaited<ReturnType<typeof loadAll>>,
): (LoadedScript & { key: string }) | null {
  const event =
    data.events.find((candidate) => candidate.id === DEMO_EVENT_ID) ??
    data.events.find((candidate) => candidate.isDemo) ??
    [...data.events].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const venue = data.venues.find(
    (candidate) => candidate.id === event?.venueId,
  );
  if (!event || !venue) return null;
  const now = noonInLosAngeles(new Date(event.startsAt));
  const script = demoScript(data.shops, DEMO_ORIGIN, venue.location, now);
  return {
    ...script,
    interest: interestFor(script.alertShop, data.interests),
    visitor: {
      ...demoVisitor(data.shops, data.interests, script.alertShop, {
        origin: DEMO_ORIGIN,
        event,
        venue,
        now,
      }),
      event,
      venue,
    },
    key: `${venue.id}:${script.alertShop?.id ?? 'none'}`,
  };
}

function interestFor(shop: Shop | null, interests: readonly Interest[]) {
  if (!shop) return null;
  return (
    interests.find((interest) => shop.interests.includes(interest.id)) ?? null
  );
}
