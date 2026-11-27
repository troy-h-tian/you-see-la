import { act, fireEvent } from '@testing-library/react-native';
import { Alert, Dimensions, type AlertButton } from 'react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { setLocale } from '@/i18n';
import { DEMO_ORIGIN, resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

jest.mock('@/data/repository', () => {
  const actual = jest.requireActual('@/data/repository');
  const schema = jest.requireActual('@/data/schema');
  return {
    ...actual,
    eventRepository: actual.createJsonRepository(
      'event',
      schema.eventSchema,
      jest.requireActual('@/data/__fixtures__/events.json'),
    ),
  };
});

const initialWindow = Dimensions.get('window');
const initialScreen = Dimensions.get('screen');

beforeEach(() => {
  const store = useAppStore.getState();
  store.reset();
  resetDemoSession();
  store.toggleEvent('fixture-demo-afternoon');
  store.setInterests(['coffee', 'records']);
  store.startPlan('fixture-demo-afternoon', DEMO_ORIGIN);
  store.completeOnboarding();
});

afterEach(async () => {
  jest.restoreAllMocks();
  Dimensions.set({ window: initialWindow, screen: initialScreen });
  await act(async () => setLocale('en'));
});

it('shows the picked tickets and interests', async () => {
  await renderRouter('./app', { initialUrl: '/you' });
  expect(
    await screen.findByText('Fixture demo event, afternoon'),
  ).toBeOnTheScreen();
  expect(screen.getByText('2 interests')).toBeOnTheScreen();
  expect(screen.getByText('Coffee')).toBeOnTheScreen();
  expect(screen.getByText('Records and music gear')).toBeOnTheScreen();
  expect(unlabeledPressables()).toEqual([]);
});

it('says so when no ticket is picked', async () => {
  useAppStore.getState().toggleEvent('fixture-demo-afternoon');
  await renderRouter('./app', { initialUrl: '/you' });
  expect(await screen.findByText('No tickets added')).toBeOnTheScreen();
});

it('switches the language from the You tab', async () => {
  await renderRouter('./app', { initialUrl: '/you' });
  await fireEvent.press(
    await screen.findByRole('checkbox', { name: 'Español' }),
  );
  expect(await screen.findByRole('header', { name: 'Tú' })).toBeOnTheScreen();
  expect(useAppStore.getState().locale).toBe('es');
});

it('starts over only after the visitor confirms', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await renderRouter('./app', { initialUrl: '/you' });
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Start over' }),
  );
  const buttons: AlertButton[] = alert.mock.calls[0]?.[2] ?? [];
  expect(buttons.map((button) => button.text)).toEqual([
    'Cancel',
    'Start over',
  ]);
  expect(useAppStore.getState().onboardingComplete).toBe(true);

  await act(async () => buttons[1]?.onPress?.());
  expect(await screen.findByText('Choose your language')).toBeOnTheScreen();
  expect(useAppStore.getState().eventIds).toEqual([]);
});

it('holds its layout at the largest text size', async () => {
  Dimensions.set({
    window: { ...initialWindow, fontScale: 3.1 },
    screen: { ...initialScreen, fontScale: 3.1 },
  });
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  await renderRouter('./app', { initialUrl: '/you' });
  expect(
    await screen.findByRole('button', { name: 'Start over' }),
  ).toBeOnTheScreen();
  expect(error).not.toHaveBeenCalled();
});
