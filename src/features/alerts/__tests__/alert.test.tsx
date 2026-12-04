import { act, fireEvent } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';
import { renderRouter, screen } from 'expo-router/testing-library';
import { alertConfig } from '@/domain/alerts';
import { between, fixtureShop } from '@/domain/__testutils__/helpers';
import type { Shop } from '@/domain/types';
import {
  advanceDemoTime,
  DEMO_PATH,
  DEMO_ORIGIN,
  demoLocation,
  resetDemoSession,
} from '@/location/session';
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

jest.mock('react-native-confetti-cannon', () => {
  const React = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: () => React.createElement(View, { testID: 'confetti' }),
  };
});

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}));

const point = (step: number) => DEMO_PATH[step]!.position;

/** A shop on the demo walk, halfway between two of its steps (about 100 m from each). */
const shopNear = (id: string, step: number, interests = ['records']) =>
  fixtureShop({
    id,
    name: `Fixture ${id}`,
    location: between(point(step), point(step + 1), 0.5),
    interests,
  });

const stepTo = async (step: number) => {
  await act(async () => {
    while (demoLocation.current() !== point(step) && demoLocation.step());
  });
};

let reduceMotion = false;

beforeEach(() => {
  reduceMotion = false;
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockImplementation(() => Promise.resolve(reduceMotion));
  mockShops = [shopNear('first', 3), shopNear('second', 8)];
  resetDemoSession();
  const store = useAppStore.getState();
  store.reset();
  store.setInterests(['records']);
  store.startPlan('fixture-demo-afternoon', DEMO_ORIGIN);
  store.completeOnboarding();
});

afterEach(() => jest.restoreAllMocks());

async function openApp() {
  await renderRouter('./app', { initialUrl: '/' });
  await screen.findByRole('button', { name: 'Show timeline' });
}

describe('nearby alert', () => {
  it('appears near a matching shop, with confetti and a light haptic', async () => {
    await openApp();
    await stepTo(3);
    expect(
      await screen.findByText('Fixture first is right here!'),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('About 50 m away. Matches: Records and music gear.'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('confetti')).toBeOnTheScreen();
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    expect(useAppStore.getState().alertsShown).toEqual(['first']);
  });

  it('shows a plain sheet with no confetti under Reduce Motion', async () => {
    reduceMotion = true;
    await openApp();
    await stepTo(3);
    expect(
      await screen.findByText('Fixture first is right here!'),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('confetti')).toBeNull();
  });

  it('alerts once per shop', async () => {
    await openApp();
    await stepTo(3);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Not now' }),
    );
    await act(async () => advanceDemoTime(alertConfig.minGapMinutes + 5));
    await act(async () => demoLocation.reset());
    await stepTo(3);
    expect(screen.queryByText('Fixture first is right here!')).toBeNull();
    expect(useAppStore.getState().alertsShown).toEqual(['first']);
  });

  it('keeps alerts at least ten minutes apart', async () => {
    mockShops = [shopNear('first', 3), shopNear('second', 5)];
    await openApp();
    await stepTo(3);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Not now' }),
    );
    await act(async () => advanceDemoTime(alertConfig.minGapMinutes - 1));
    await stepTo(5);
    expect(screen.queryByText('Fixture second is right here!')).toBeNull();
    await act(async () => advanceDemoTime(1));
    await stepTo(6);
    expect(
      await screen.findByText('Fixture second is right here!'),
    ).toBeOnTheScreen();
  });

  it('adds the shop to my day from the alert', async () => {
    await openApp();
    await stepTo(3);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Add to my day' }),
    );
    expect(
      useAppStore.getState().plan?.stops.map((stop) => stop.shopId),
    ).toEqual(['first']);
    expect(screen.queryByText('Fixture first is right here!')).toBeNull();
  });

  it('opens the shop card from the alert', async () => {
    await openApp();
    await stepTo(3);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'See the shop' }),
    );
    expect(screen).toHavePathname('/shop/first');
  });

  it('ignores shops that match none of the interests', async () => {
    mockShops = [shopNear('first', 3, ['coffee'])];
    await openApp();
    await stepTo(4);
    expect(screen.queryByText(/is right here/)).toBeNull();
  });

  it('labels every pressable on the sheet', async () => {
    await openApp();
    await stepTo(3);
    await screen.findByText('Fixture first is right here!');
    expect(unlabeledPressables()).toEqual([]);
  });
});
