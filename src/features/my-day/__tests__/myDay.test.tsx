import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { planConfig } from '@/domain/detour';
import { walkingMinutesExact } from '@/domain/geo';
import { rankStops } from '@/domain/ranking';
import {
  between,
  everyDay,
  fixtureShop,
  SOFI,
} from '@/domain/__testutils__/helpers';
import type { Shop } from '@/domain/types';
import { DEMO_ORIGIN, DEMO_START, resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

let mockShops: Shop[] = [];

jest.mock('@/data/repository', () => {
  const actual = jest.requireActual('@/data/repository');
  const schema = jest.requireActual('@/data/schema');
  return {
    ...actual,
    shopRepository: {
      getAll: () => Promise.resolve(mockShops),
      getById: (id: string) =>
        Promise.resolve(mockShops.find((shop) => shop.id === id) ?? null),
      getByIds: (ids: string[]) =>
        Promise.resolve(mockShops.filter((shop) => ids.includes(shop.id))),
    },
    eventRepository: actual.createJsonRepository(
      'event',
      schema.eventSchema,
      jest.requireActual('@/data/__fixtures__/events.json'),
    ),
  };
});

const EVENT_ID = 'fixture-demo-afternoon';
const EVENT_START = new Date('2028-07-22T18:00:00-07:00');

/** Three shops along the walk from the demo start to SoFi Stadium, slightly off the straight line. */
function corridorShops(): Shop[] {
  const offset = (fraction: number, lng: number) => {
    const point = between(DEMO_ORIGIN, SOFI.location, fraction);
    return { lat: point.lat, lng: point.lng + lng };
  };
  return [
    fixtureShop({
      id: 'fixture-records',
      name: 'Fixture Records Co.',
      location: offset(0.3, 0.002),
      category: 'records',
      interests: ['records'],
      tags: ['family-owned'],
    }),
    fixtureShop({
      id: 'fixture-coffee',
      name: 'Fixture Unknown Hours Coffee',
      location: offset(0.6, -0.002),
      category: 'coffee',
      interests: ['coffee'],
      hours: null,
    }),
    fixtureShop({
      id: 'fixture-vintage',
      name: 'Fixture Vintage Threads',
      location: offset(0.8, 0.001),
      category: 'vintage',
      interests: ['vintage'],
    }),
  ];
}

beforeEach(() => {
  mockShops = corridorShops();
  resetDemoSession();
  const store = useAppStore.getState();
  store.reset();
  store.setInterests(['records', 'coffee', 'vintage']);
  store.toggleEvent(EVENT_ID);
  store.startPlan(EVENT_ID, DEMO_ORIGIN);
  store.completeOnboarding();
});

async function openMyDay() {
  await renderRouter('./app', { initialUrl: '/' });
  await screen.findByText('On your way');
}

function renderedText(): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string') {
      out.push(node);
      return;
    }
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    const { props, children } = node as {
      props: Record<string, unknown>;
      children: unknown[] | null;
    };
    if (typeof props.accessibilityLabel === 'string')
      out.push(props.accessibilityLabel);
    (children ?? []).forEach(walk);
  };
  walk(screen.toJSON());
  return out;
}

/** Leave-by worked out by hand: event start − arrive early − dwell per stop − walking, rounded up once. */
function expectedLeaveBy(stops: readonly Shop[]): Date {
  const points = [
    DEMO_ORIGIN,
    ...stops.map((shop) => shop.location),
    SOFI.location,
  ];
  let walking = 0;
  for (let index = 1; index < points.length; index += 1)
    walking += walkingMinutesExact(points[index - 1]!, points[index]!);
  const minutes =
    planConfig.arriveEarlyMinutes +
    planConfig.dwellMinutes * stops.length +
    Math.ceil(walking - 0.01);
  return new Date(EVENT_START.getTime() - minutes * 60_000);
}

const timeText = (date: Date) =>
  new Intl.DateTimeFormat('en', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

const leaveByText = (date: Date) =>
  new RegExp(`^Leave by ${timeText(date).replace(' ', '\\s')}$`);

describe('My Day', () => {
  it('shows the timeline from now to the event start', async () => {
    await openMyDay();
    expect(screen.getByText(/^Now, 12:00\sPM$/)).toBeOnTheScreen();
    expect(
      screen.getByText(leaveByText(expectedLeaveBy([]))),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(/^Be at SoFi Stadium by 5:30\sPM$/),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(/^Fixture demo event, afternoon starts at 6:00\sPM$/),
    ).toBeOnTheScreen();
  });

  it('adding a stop updates the plan, leave-by and the list', async () => {
    await openMyDay();
    const records = mockShops[0]!;
    await fireEvent.press(
      screen.getByRole('button', { name: 'Add Fixture Records Co. to my day' }),
    );
    expect(
      useAppStore.getState().plan?.stops.map((stop) => stop.shopId),
    ).toEqual(['fixture-records']);
    expect(
      screen.getByText(leaveByText(expectedLeaveBy([records]))),
    ).toBeOnTheScreen();
    expect(
      screen.queryByRole('button', {
        name: 'Add Fixture Records Co. to my day',
      }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Open Fixture Records Co.' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('about 20 min here')).toBeOnTheScreen();
  });

  it('Undo restores the exact previous plan', async () => {
    await openMyDay();
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Add Fixture Vintage Threads to my day',
      }),
    );
    const before = structuredClone(useAppStore.getState().plan);
    const beforeLocations = { ...useAppStore.getState().stopLocations };
    await fireEvent.press(
      screen.getByRole('button', { name: 'Add Fixture Records Co. to my day' }),
    );
    expect(useAppStore.getState().plan?.stops).toHaveLength(2);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Undo adding Fixture Records Co.' }),
    );
    expect(useAppStore.getState().plan).toEqual(before);
    expect(useAppStore.getState().stopLocations).toEqual(beforeLocations);
    expect(
      screen.getByRole('button', { name: 'Add Fixture Records Co. to my day' }),
    ).toBeOnTheScreen();
  });

  it('takes the Undo offer down after five seconds', async () => {
    jest.useFakeTimers();
    try {
      await openMyDay();
      await fireEvent.press(
        screen.getByRole('button', {
          name: 'Add Fixture Records Co. to my day',
        }),
      );
      expect(
        screen.getByRole('button', { name: 'Undo adding Fixture Records Co.' }),
      ).toBeOnTheScreen();
      await act(async () => jest.advanceTimersByTime(4_900));
      expect(
        screen.getByRole('button', { name: 'Undo adding Fixture Records Co.' }),
      ).toBeOnTheScreen();
      await act(async () => jest.advanceTimersByTime(200));
      expect(
        screen.queryByRole('button', {
          name: 'Undo adding Fixture Records Co.',
        }),
      ).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('reorders and removes stops, updating leave-by each time', async () => {
    await openMyDay();
    const [records, , vintage] = mockShops;
    await fireEvent.press(
      screen.getByRole('button', { name: 'Add Fixture Records Co. to my day' }),
    );
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Add Fixture Vintage Threads to my day',
      }),
    );
    expect(
      screen.getByText(leaveByText(expectedLeaveBy([records!, vintage!]))),
    ).toBeOnTheScreen();

    // The arithmetic in the PR: 6:00 PM − (30 early + 2 × 20 dwell + 66 walking) = 3:44 PM.
    expect(screen.getByText(/^Leave by 3:44\sPM$/)).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Move Fixture Vintage Threads earlier',
      }),
    );
    expect(
      useAppStore.getState().plan?.stops.map((stop) => stop.shopId),
    ).toEqual(['fixture-vintage', 'fixture-records']);
    expect(
      screen.getByText(leaveByText(expectedLeaveBy([vintage!, records!]))),
    ).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Remove Fixture Vintage Threads from my day',
      }),
    );
    expect(
      screen.getByText(leaveByText(expectedLeaveBy([records!]))),
    ).toBeOnTheScreen();
  });

  it('marks a shop with unknown hours', async () => {
    await openMyDay();
    expect(screen.getByText('Fixture Unknown Hours Coffee')).toBeOnTheScreen();
    expect(screen.getByText('Hours not listed')).toBeOnTheScreen();
  });

  it('shows reasons and the extra minutes, never a score', async () => {
    await openMyDay();
    expect(
      screen.getByText('Matches: Records and music gear'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Family-owned')).toBeOnTheScreen();
    const scores = rankStops(mockShops, {
      interests: ['records', 'coffee', 'vintage'],
      origin: DEMO_ORIGIN,
      plannedShops: [],
      event: {
        id: EVENT_ID,
        name: { en: 'x' },
        venueId: SOFI.id,
        startsAt: EVENT_START.toISOString(),
        isDemo: true,
      },
      venue: SOFI,
      now: DEMO_START,
    }).map((stop) => stop.score);
    const text = renderedText().join('\n');
    expect(text).not.toMatch(/score|boost/i);
    for (const score of scores) {
      for (const digits of [1, 2, 3])
        expect(text).not.toContain(score.toFixed(digits));
    }
  });

  it('shows an honest empty state when every shop is closed', async () => {
    mockShops = corridorShops().map((shop) => ({
      ...shop,
      hours: everyDay(60, 120),
    }));
    await openMyDay();
    expect(
      screen.getByText('Nothing open on your route before the event.'),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Add / })).toBeNull();
  });

  it('says the shop list is not loaded when there is no shop data', async () => {
    mockShops = [];
    await openMyDay();
    expect(
      screen.getByText(
        "No shops to suggest yet. The shop list for the corridor isn't loaded.",
      ),
    ).toBeOnTheScreen();
  });

  it('opens the shop when a suggestion is tapped', async () => {
    await openMyDay();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Open Fixture Records Co.' }),
    );
    expect(screen).toHavePathname('/shop/fixture-records');
  });

  it('labels every pressable', async () => {
    await openMyDay();
    expect(unlabeledPressables()).toEqual([]);
  });
});
