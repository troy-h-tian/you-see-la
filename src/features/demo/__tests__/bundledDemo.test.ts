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
import { walkingRoutes } from '@/features/my-day/routes';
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
