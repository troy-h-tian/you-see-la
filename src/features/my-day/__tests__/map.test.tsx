import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { between, fixtureShop, SOFI } from '@/domain/__testutils__/helpers';
import type { Shop } from '@/domain/types';
import { DEMO_ORIGIN, resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

jest.mock('react-native-maps', () => {
  const React = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  type MockProps = Record<string, unknown> & { children?: unknown };
  const MapView = ({ children, accessibilityLabel }: MockProps) =>
    React.createElement(View, { testID: 'map', accessibilityLabel }, children);
  const Marker = ({
    children,
    identifier,
    accessibilityLabel,
    onPress,
  }: MockProps) =>
    React.createElement(
      View,
      { testID: `marker-${identifier}`, accessibilityLabel, onPress },
      children,
    );
  const Polyline = ({ coordinates, lineDashPattern }: MockProps) =>
    React.createElement(View, { testID: 'leg', coordinates, lineDashPattern });
  return { __esModule: true, default: MapView, Marker, Polyline };
});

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

async function openMap() {
  await renderRouter('./app', { initialUrl: '/map' });
  await screen.findByTestId('map');
}

const plannedIds = () =>
  useAppStore.getState().plan?.stops.map((stop) => stop.shopId);

describe('Map', () => {
  it('marks the start, the venue and each suggestion', async () => {
    await openMap();
    expect(screen.getByTestId('marker-start')).toBeOnTheScreen();
    expect(screen.getByTestId('marker-venue')).toBeOnTheScreen();
    for (const shop of mockShops)
      expect(
        screen.getByTestId(`marker-suggestion-${shop.id}`),
      ).toBeOnTheScreen();
    expect(screen.getAllByTestId('leg')).toHaveLength(1);
  });

  it('adds a stop from a marker callout, numbered, with a dashed leg each side', async () => {
    await openMap();
    await fireEvent.press(
      screen.getByTestId('marker-suggestion-fixture-records'),
    );
    expect(plannedIds()).toEqual([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Add to route' }));
    expect(plannedIds()).toEqual(['fixture-records']);
    expect(screen.getByTestId('marker-stop-fixture-records')).toBeOnTheScreen();
    expect(
      screen.queryByTestId('marker-suggestion-fixture-records'),
    ).toBeNull();
    const legs = screen.getAllByTestId('leg');
    expect(legs).toHaveLength(2);
    for (const leg of legs) expect(leg.props.lineDashPattern).toHaveLength(2);
    expect(screen.getByTestId('marker-stop-fixture-records')).toHaveTextContent(
      '1',
    );
  });

  it('undoes the most recent add and expires after five seconds', async () => {
    await openMap();
    const name = 'Add Fixture Vintage Threads to my day';
    jest.useFakeTimers();
    try {
      await fireEvent.press(screen.getByRole('button', { name }));
      expect(plannedIds()).toEqual(['fixture-vintage']);
      await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
      expect(plannedIds()).toEqual([]);
      await fireEvent.press(screen.getByRole('button', { name }));
      await act(async () => jest.advanceTimersByTime(4999));
      expect(screen.getByRole('button', { name: 'Undo' })).toBeOnTheScreen();
      await act(async () => jest.advanceTimersByTime(1));
      expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
      expect(plannedIds()).toEqual(['fixture-vintage']);
    } finally {
      jest.useRealTimers();
    }
  });

  it('puts a new stop at the best position and lets you reorder and remove', async () => {
    await openMap();
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Add Fixture Vintage Threads to my day',
      }),
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Add Fixture Records Co. to my day' }),
    );
    // Records sits earlier on the walk, so it goes first even though it was added second.
    expect(plannedIds()).toEqual(['fixture-records', 'fixture-vintage']);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Move Fixture Records Co. later' }),
    );
    expect(plannedIds()).toEqual(['fixture-vintage', 'fixture-records']);
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Remove Fixture Records Co. from my day',
      }),
    );
    expect(plannedIds()).toEqual(['fixture-vintage']);
    expect(screen.getAllByTestId('leg')).toHaveLength(2);
  });

  it('labels every pressable', async () => {
    await openMap();
    expect(unlabeledPressables()).toEqual([]);
  });
});
