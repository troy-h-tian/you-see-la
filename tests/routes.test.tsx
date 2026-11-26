import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { useAppStore } from '@/state/store';

beforeEach(() => useAppStore.getState().reset());

it('opens onboarding on first launch', async () => {
  await renderRouter('./app', { initialUrl: '/' });
  expect(await screen.findByText('Choose your language')).toBeOnTheScreen();
  expect(screen).toHavePathname('/welcome');
});

it('opens My Day once onboarding is done, and reaches the remaining routes', async () => {
  useAppStore.getState().completeOnboarding();
  await renderRouter('./app', { initialUrl: '/' });
  expect(
    await screen.findByRole('header', { name: 'My Day' }),
  ).toBeOnTheScreen();

  await testRouter.push('/you');
  await fireEvent.press(await screen.findByRole('link', { name: 'You' }));
  expect(screen).toHavePathname('/shop/placeholder');
  expect(
    await screen.findByText("We couldn't find this shop."),
  ).toBeOnTheScreen();

  await testRouter.push('/dev/ui');
  expect(
    await screen.findByRole('header', { name: 'Component gallery' }),
  ).toBeOnTheScreen();
});
