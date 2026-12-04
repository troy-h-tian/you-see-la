// The live demo end to end, driven the way the presenter drives it: through the demo controls.
import { act, fireEvent } from '@testing-library/react-native';
import { AccessibilityInfo, Dimensions } from 'react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { between, fixtureShop } from '@/domain/__testutils__/helpers';
import type { Shop } from '@/domain/types';
import { setLocale } from '@/i18n';
import {
  DEMO_ORIGIN,
  DEMO_START,
  demoClock,
  demoLocation,
  resetDemoSession,
} from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';
import { STEP_PAUSE_MS } from '../script';

const SOFI = { lat: 33.9535, lng: -118.3392 };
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

const alertShop = fixtureShop({
  id: 'fixture-demo-coffee',
  name: 'Fixture Corner Coffee',
  category: 'coffee',
  interests: ['coffee'],
  location: between(DEMO_ORIGIN, SOFI, 0.4),
});

const initialWindow = Dimensions.get('window');
const initialScreen = Dimensions.get('screen');

beforeEach(() => {
  mockShops = [alertShop];
  useAppStore.getState().reset();
  resetDemoSession();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(false);
});

afterEach(async () => {
  jest.useRealTimers();
  Dimensions.set({ window: initialWindow, screen: initialScreen });
  await act(async () => setLocale('en'));
});

async function onboard() {
  await renderRouter('./app', { initialUrl: '/' });
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Get started' }),
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Use the demo walk' }),
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Continue' }),
  );
  await fireEvent.press(
    await screen.findByRole('checkbox', {
      name: 'Fixture demo event, afternoon',
    }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  await fireEvent.press(
    await screen.findByRole('checkbox', { name: 'Coffee' }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Show my day' }));
}

async function openControls() {
  await fireEvent(
    await screen.findByRole('header', { name: 'My Day' }),
    'longPress',
  );
  return screen.findByRole('header', { name: 'Demo controls' });
}

it('runs the whole demo from first launch to the alert and back', async () => {
  await onboard();
  await fireEvent.press(await screen.findByRole('tab', { name: 'Stops' }));
  expect(await screen.findByText('Fixture Corner Coffee')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('tab', { name: 'Schedule' }));

  await openControls();
  expect(
    await screen.findByText('The walk passes Fixture Corner Coffee.'),
  ).toBeOnTheScreen();
  expect(
    screen.getByText('Pick Coffee on the interests screen so it alerts.'),
  ).toBeOnTheScreen();
  expect(unlabeledPressables()).toEqual([]);

  await fireEvent.press(screen.getByRole('checkbox', { name: '3:00 PM' }));
  expect(screen.getByText('Demo time: 3:00 PM')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { name: '12:00 PM' }));
  expect(demoClock.now()).toEqual(DEMO_START);

  jest.useFakeTimers();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Jump just before the alert' }),
  );
  expect(screen.queryByRole('header', { name: 'Demo controls' })).toBeNull();
  expect(useAppStore.getState().alertsShown).toEqual([]);
  await openControls();
  await fireEvent.press(screen.getByRole('button', { name: 'Next step' }));
  await act(async () => jest.advanceTimersByTime(STEP_PAUSE_MS));
  jest.useRealTimers();

  expect(
    await screen.findByText('Fixture Corner Coffee is right here!'),
  ).toBeOnTheScreen();
  expect(screen.getByTestId('confetti')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Add to my day' }));
  expect(useAppStore.getState().plan?.stops.map((stop) => stop.shopId)).toEqual(
    ['fixture-demo-coffee'],
  );

  await openControls();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Switch to Español' }),
  );
  expect(
    await screen.findByRole('header', { name: 'Controles de la demo' }),
  ).toBeOnTheScreen();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Volver al primer inicio' }),
  );

  expect(await screen.findByText('Choose your language')).toBeOnTheScreen();
  expect(screen).toHavePathname('/welcome');
  expect(useAppStore.getState().plan).toBeNull();
  expect(demoLocation.stepIndex).toBe(0);
});

it('steps the walk and says when no shop on the way can alert', async () => {
  mockShops = [{ ...alertShop, hours: null }];
  await onboard();
  await openControls();
  expect(
    await screen.findByText(
      'No shop with listed hours is open on the way, so this walk has no alert.',
    ),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Jump just before the alert' }).props
      .accessibilityState,
  ).toMatchObject({ disabled: true });
  const total = demoLocation.stepCount;
  expect(screen.getByText(`Step 1 of ${total}`)).toBeOnTheScreen();

  jest.useFakeTimers();
  await fireEvent.press(screen.getByRole('button', { name: 'Next step' }));
  await act(async () => jest.advanceTimersByTime(STEP_PAUSE_MS));
  jest.useRealTimers();
  expect(demoLocation.stepIndex).toBe(1);

  await openControls();
  expect(screen.getByText(`Step 2 of ${total}`)).toBeOnTheScreen();
  await fireEvent.press(
    screen.getByRole('button', { name: 'Restart the walk' }),
  );
  expect(screen.getByText(`Step 1 of ${total}`)).toBeOnTheScreen();
});

it('skips setup as the demo visitor, in the language on screen, and still alerts', async () => {
  const planned = fixtureShop({
    id: 'fixture-demo-records',
    name: 'Fixture Records Co.',
    interests: ['records'],
    location: between(DEMO_ORIGIN, SOFI, 0.2),
  });
  mockShops = [alertShop, planned];
  await renderRouter('./app', { initialUrl: '/' });
  await fireEvent.press(
    await screen.findByRole('checkbox', { name: 'Español' }),
  );
  await fireEvent.press(
    await screen.findByRole('button', {
      name: 'Saltar la configuración como visitante de demo',
    }),
  );

  expect(await screen.findByText('Fixture Records Co.')).toBeOnTheScreen();
  const state = useAppStore.getState();
  expect(state.locale).toBe('es');
  expect(state.onboardingComplete).toBe(true);
  expect(state.eventIds).toEqual(['fixture-demo-afternoon']);
  expect(state.interests).toEqual(['coffee', 'records']);
  expect(state.plan?.stops.map((stop) => stop.shopId)).toEqual([
    'fixture-demo-records',
  ]);

  await fireEvent(
    await screen.findByRole('header', { name: 'Mi día' }),
    'longPress',
  );
  jest.useFakeTimers();
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Mostrar el aviso ahora' }),
  );
  await act(async () => jest.advanceTimersByTime(STEP_PAUSE_MS));
  jest.useRealTimers();
  expect(await screen.findByTestId('confetti')).toBeOnTheScreen();
});

it('holds its layout at the largest text size', async () => {
  await onboard();
  await act(async () =>
    Dimensions.set({
      window: { ...initialWindow, fontScale: 3.1 },
      screen: { ...initialScreen, fontScale: 3.1 },
    }),
  );
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  await openControls();
  expect(
    await screen.findByRole('button', { name: 'Reset to first launch' }),
  ).toBeOnTheScreen();
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});
