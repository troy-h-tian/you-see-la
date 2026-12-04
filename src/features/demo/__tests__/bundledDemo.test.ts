import {
  eventRepository,
  interestRepository,
  shopRepository,
  venueRepository,
} from '@/data/repository';
import { shouldAlert } from '@/domain/alerts';
import { leaveBy } from '@/domain/detour';
import { openStatusAt } from '@/domain/hours';
import { rankStops } from '@/domain/ranking';
import type { InterestId } from '@/domain/types';
import { walkingRoutes } from '@/features/my-day/routes';
import { SUGGESTION_LIMIT } from '@/features/my-day/useMyDay';
import { START_AREAS } from '@/location/areas';
import {
  appClock,
  appLocation,
  resetDemoSession,
  setManualLocation,
  setPlanningDate,
} from '@/location/session';
import {
  DEMO_EVENT_ID,
  DEMO_ORIGIN,
  DEMO_START,
  demoScript,
  demoVisitor,
} from '../script';

it('rehearses the exact bundled ticket, recommendations, and ordinary proximity alert', async () => {
  const [events, venues, shops, categories] = await Promise.all([
    eventRepository.getAll(),
    venueRepository.getAll(),
    shopRepository.getAll(),
    interestRepository.getAll(),
  ]);
  const event = events.find(({ id }) => id === DEMO_EVENT_ID)!;
  const venue = venues.find(({ id }) => id === event.venueId)!;
  const context = { event, venue, origin: DEMO_ORIGIN, now: DEMO_START };
  const script = demoScript(shops, DEMO_ORIGIN, venue.location, DEMO_START);
  const { interests } = demoVisitor(
    shops,
    categories,
    script.alertShop,
    context,
  );
  const ranking = rankStops(shops, {
    ...context,
    interests,
    plannedShops: [],
  }).slice(0, 5);
  expect(ranking).toHaveLength(5);
  expect(ranking.every(({ shop }) => shop.hours !== null)).toBe(true);
  expect(
    ranking.every(({ shop }) =>
      shop.interests.some((id) => interests.includes(id)),
    ),
  ).toBe(true);
  expect(new Set(ranking.flatMap(({ reasons }) => reasons))).toEqual(
    new Set(['matches-interest', 'best-in-town', 'novel', 'family-owned']),
  );

  const stop = ranking[0]!.shop;
  expect(stop.name).toBe('Dulan’s on Crenshaw');
  const start = {
    origin: DEMO_ORIGIN,
    destination: venue.location,
    startsAt: new Date(event.startsAt),
    walk: walkingRoutes.minutes,
  };
  const before = leaveBy({ ...start, stops: [] });
  const after = leaveBy({ ...start, stops: [stop.location] });
  expect(after.getTime()).toBeLessThan(before.getTime());
  expect(after.getTime()).toBeGreaterThan(DEMO_START.getTime());

  const alert = script.alertShop!;
  expect(alert.name).toBe('Black Lantern Books');
  expect(openStatusAt(alert.hours, DEMO_START)).toBe('open');
  const alertContext = {
    interests,
    plannedShopIds: [stop.id],
    alertsShown: [],
    lastAlertAt: null,
  };
  const beforeAlert = script.beforeAlertStep!;
  expect(
    shouldAlert(
      script.path[beforeAlert]!.position,
      DEMO_START,
      shops,
      alertContext,
    ),
  ).toBeNull();
  expect(
    shouldAlert(
      script.path[beforeAlert + 1]!.position,
      DEMO_START,
      shops,
      alertContext,
    )?.id,
  ).toBe(alert.id);
});

it('keeps Expo/Crenshaw suggestions stable with Dulan’s planned, even at night on the phone', async () => {
  const [ticket, shops] = await Promise.all([
    eventRepository.getById(DEMO_EVENT_ID),
    shopRepository.getAll(),
  ]);
  const event = ticket!;
  const venue = (await venueRepository.getById(event.venueId))!;
  const planned = shops.find(
    ({ id }) => id === 'dulans-on-crenshaw-n3591058883',
  )!;
  const station = START_AREAS.find(({ id }) => id === 'expo-crenshaw')!;
  const picks: InterestId[][] = [
    ['local-eats', 'coffee'],
    ['local-eats', 'coffee', 'bakeries-sweets'],
  ];
  const suggestionsAt = (phoneTime: string) => {
    jest.setSystemTime(new Date(phoneTime));
    resetDemoSession();
    setManualLocation(station.location);
    setPlanningDate(event.startsAt);

    return picks.map((interests) =>
      rankStops(shops, {
        event,
        venue,
        interests,
        origin: appLocation.current(),
        plannedShops: [planned],
        now: appClock.now(),
      })
        .slice(0, SUGGESTION_LIMIT)
        .map(({ shop }) => shop.id),
    );
  };

  jest.useFakeTimers();
  try {
    const midday = suggestionsAt('2026-12-03T12:00:00-08:00');
    expect(suggestionsAt('2026-12-03T21:00:00-08:00')).toEqual(midday);
    for (const suggestions of midday) {
      expect(suggestions).toHaveLength(5);
      expect(suggestions).not.toContain(planned.id);
    }
  } finally {
    resetDemoSession();
    jest.useRealTimers();
  }
});
