// Edge states from the P8 polish pass: a very long shop name, at the largest text size, on every
// screen that shows a shop name.
import { act, fireEvent } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { between, fixtureShop, SOFI } from '@/domain/__testutils__/helpers';
import type { Shop } from '@/domain/types';
import { DEMO_ORIGIN, resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';

jest.mock('react-native-maps', () => {
  const React = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  type MockProps = Record<string, unknown> & { children?: unknown };
  const MapView = ({ children, accessibilityLabel }: MockProps) =>
    React.createElement(View, { testID: 'map', accessibilityLabel }, children);
  const Marker = ({ children, accessibilityLabel }: MockProps) =>
    React.createElement(View, { accessibilityLabel }, children);
  const Polyline = () => null;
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

const LONG_NAME =
  'Fixture Leimert Park Family Records, Tapes, Turntables and Repair Workshop Co.';

const initialWindow = Dimensions.get('window');
const initialScreen = Dimensions.get('screen');

beforeEach(async () => {
  mockShops = [
    fixtureShop({
      id: 'fixture-long',
      name: LONG_NAME,
      location: between(DEMO_ORIGIN, SOFI.location, 0.5),
      hours: null,
      ownersPick: null,
      photo: null,
    }),
  ];
  resetDemoSession();
  const store = useAppStore.getState();
  store.reset();
  store.setInterests(['records']);
  store.toggleEvent('fixture-demo-afternoon');
  store.startPlan('fixture-demo-afternoon', DEMO_ORIGIN);
  store.completeOnboarding();
  await act(async () =>
    Dimensions.set({
      window: { ...initialWindow, fontScale: 3.1 },
      screen: { ...initialScreen, fontScale: 3.1 },
    }),
  );
});

afterEach(() => {
  Dimensions.set({ window: initialWindow, screen: initialScreen });
  jest.restoreAllMocks();
});

it.each([
  ['Stops, as a suggestion', '/', false, 'Stops'],
  ['Schedule, as a stop', '/', true, null],
  ['Stops, as a planned stop', '/', true, 'Stops'],
  ['the shop card', '/shop/fixture-long', false, null],
])(
  'shows the whole long name on %s at the largest text size',
  async (_where, url, planned, tab) => {
    if (planned)
      useAppStore.getState().addStop(
        {
          shopId: 'fixture-long',
          location: mockShops[0]!.location,
          addedAt: '2028-07-22T19:00:00Z',
        },
        SOFI.location,
      );
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await renderRouter('./app', { initialUrl: url });
    if (tab) {
      await screen.findByRole('button', { name: 'Show timeline' });
      await fireEvent.press(screen.getByRole('tab', { name: tab }));
    }
    const names = await screen.findAllByText(LONG_NAME, { exact: false });
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name.props.numberOfLines).toBeUndefined();
    expect(error).not.toHaveBeenCalled();
  },
);
