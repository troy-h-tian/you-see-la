import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { useAppStore } from '@/state/store';

beforeEach(() => useAppStore.getState().reset());

it('opens onboarding on first launch', async () => {
  await renderRouter('./app', { initialUrl: '/' });
  expect(await screen.findByText('Choose your language')).toBeOnTheScreen();
  expect(screen).toHavePathname('/welcome');
});

it('opens the tabs once onboarding is done, and walks the placeholder routes', async () => {
  useAppStore.getState().completeOnboarding();
  await renderRouter('./app', { initialUrl: '/' });

  for (const [label, nextPath] of [
    ['My Day', '/map'],
    ['Map', '/you'],
    ['You', '/shop/placeholder'],
    ['Shop', '/'],
  ] as const) {
    await fireEvent.press(await screen.findByRole('link', { name: label }));
    expect(screen).toHavePathname(nextPath);
  }

  await testRouter.push('/dev/ui');
  expect(
    await screen.findByRole('header', { name: 'Component gallery' }),
  ).toBeOnTheScreen();
});
