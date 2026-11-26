import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

it('walks from the onboarding entry through every placeholder route', async () => {
  await renderRouter('./app', { initialUrl: '/' });

  for (const [label, nextPath] of [
    ['Welcome', '/nearby'],
    ['LA28 is happening near you', '/tickets'],
    ['Add your event tickets', '/interests'],
    ['Pick interests', '/'],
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
