import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { useAppStore } from '@/state/store';

beforeEach(() => useAppStore.getState().reset());

it('opens onboarding on first launch', async () => {
  await renderRouter('./app', { initialUrl: '/' });
  expect(await screen.findByText('Choose your language')).toBeOnTheScreen();
  expect(screen).toHavePathname('/welcome');
});

it('opens the map home once onboarding is done, and reaches the remaining routes', async () => {
  useAppStore.getState().completeOnboarding();
  await renderRouter('./app', { initialUrl: '/' });
  expect(
    await screen.findByRole('header', { name: 'My Day' }),
  ).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('tab', { name: 'You' }));
  expect(await screen.findByRole('header', { name: 'You' })).toBeOnTheScreen();

  await testRouter.push('/shop/placeholder');
  expect(
    await screen.findByText("We couldn't find this shop."),
  ).toBeOnTheScreen();

  await testRouter.push('/dev/ui');
  expect(
    await screen.findByRole('header', { name: 'Component gallery' }),
  ).toBeOnTheScreen();
});
