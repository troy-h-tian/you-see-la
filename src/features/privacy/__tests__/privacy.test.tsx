import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { setLocale } from '@/i18n';
import { DEMO_ORIGIN, resetDemoSession } from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

async function openYou() {
  await renderRouter('./app', { initialUrl: '/' });
  await fireEvent.press(await screen.findByRole('tab', { name: 'You' }));
}

beforeEach(() => {
  const store = useAppStore.getState();
  store.reset();
  resetDemoSession();
  store.startPlan('fixture-demo-afternoon', DEMO_ORIGIN);
  store.completeOnboarding();
});

afterEach(async () => {
  await act(async () => setLocale('en'));
});

it('opens from the You tab and covers location, check-ins, counts and keeping', async () => {
  await openYou();
  await fireEvent.press(
    await screen.findByRole('button', { name: /^Privacy/ }),
  );
  expect(
    await screen.findByRole('header', { name: 'Your privacy' }),
  ).toBeOnTheScreen();
  for (const heading of [
    'Your location',
    'When you tap I went',
    'What we count',
    'How long we keep it',
    'What we never collect',
    'Who stores it',
  ]) {
    expect(screen.getByRole('header', { name: heading })).toBeOnTheScreen();
  }
  expect(screen.getByText(/We never send it anywhere/)).toBeOnTheScreen();
  expect(unlabeledPressables()).toEqual([]);
});

it('reads in Spanish', async () => {
  await act(async () => setLocale('es'));
  await renderRouter('./app', { initialUrl: '/privacy' });
  expect(
    await screen.findByRole('header', { name: 'Tu privacidad' }),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('header', { name: 'Lo que contamos' }),
  ).toBeOnTheScreen();
});
