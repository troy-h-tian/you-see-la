import { act, fireEvent } from '@testing-library/react-native';
import { Alert, Dimensions, type AlertButton } from 'react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { setLocale } from '@/i18n';
import {
  appClock,
  DEMO_ORIGIN,
  DEMO_START,
  resetDemoSession,
  setDemoTime,
} from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

async function openYou() {
  await renderRouter('./app', { initialUrl: '/' });
  await fireEvent.press(await screen.findByRole('tab', { name: 'You' }));
}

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
  await openYou();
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
  await openYou();
  expect(await screen.findByText('No tickets added')).toBeOnTheScreen();
});

it('switches the language from the You tab', async () => {
  await openYou();
  await fireEvent.press(
    await screen.findByRole('checkbox', { name: 'Español' }),
  );
  expect(await screen.findByRole('header', { name: 'Tú' })).toBeOnTheScreen();
  expect(useAppStore.getState().locale).toBe('es');
});

it('starts over only after the visitor confirms', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await openYou();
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
  await openYou();
  expect(
    await screen.findByRole('button', { name: 'Start over' }),
  ).toBeOnTheScreen();
  expect(error).not.toHaveBeenCalled();
});

it('edits interests as a draft and applies only the saved choices', async () => {
  await openYou();
  const edit = () =>
    fireEvent.press(screen.getByRole('button', { name: 'Edit interests' }));
  await edit();
  await fireEvent.press(
    await screen.findByRole('checkbox', { name: 'Bookstores' }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(useAppStore.getState().interests).toEqual(['coffee', 'records']);

  await edit();
  await fireEvent.press(
    await screen.findByRole('checkbox', { name: 'Bookstores' }),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByText('Bookstores')).toBeOnTheScreen();
  expect(useAppStore.getState().interests).toEqual([
    'coffee',
    'records',
    'books',
  ]);
});

it('keeps the clock for an unchanged ticket and starts a new ticket at noon', async () => {
  const state = useAppStore.getState();
  state.addStop(
    {
      shopId: 'fixture-stop',
      location: DEMO_ORIGIN,
      addedAt: '2028-07-22T19:00:00Z',
    },
    DEMO_ORIGIN,
  );
  const afternoon = new Date('2028-07-22T15:00:00-07:00');
  setDemoTime(afternoon);
  await openYou();
  const edit = () =>
    fireEvent.press(screen.getByRole('button', { name: 'Edit tickets' }));
  const select = async (name: string) =>
    fireEvent.press(
      await screen.findByRole('checkbox', { name }),
    );
  const save = () =>
    fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

  await edit();
  await save();
  expect(useAppStore.getState().plan?.stops).toHaveLength(1);
  expect(appClock.now()).toEqual(afternoon);
  await edit();
  await select('Fixture demo event, afternoon');
  await save();
  expect(useAppStore.getState().plan).toBeNull();
  expect(await screen.findByText('No tickets added')).toBeOnTheScreen();
  expect(appClock.now()).toEqual(DEMO_START);

  await edit();
  await select('Fixture demo event, morning');
  await save();
  expect(useAppStore.getState().plan?.stops).toEqual([]);
  expect(useAppStore.getState().plan?.eventId).toBe('fixture-demo-morning');
  expect(useAppStore.getState().onboardingComplete).toBe(true);
  expect(appClock.now()).toEqual(new Date('2028-07-23T12:00:00-07:00'));
});
