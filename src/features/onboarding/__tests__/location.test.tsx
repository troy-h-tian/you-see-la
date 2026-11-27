import { fireEvent } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { renderRouter, screen } from 'expo-router/testing-library';
import { START_AREAS } from '@/location/areas';
import {
  appLocation,
  locationMode,
  resetDemoSession,
} from '@/location/session';
import { useAppStore } from '@/state/store';
import { unlabeledPressables } from '../../../../tests/a11y';

const ask = jest.mocked(Location.requestForegroundPermissionsAsync);
type Answer = Awaited<
  ReturnType<typeof Location.requestForegroundPermissionsAsync>
>;
const answer = (granted: boolean, canAskAgain = true) =>
  ask.mockResolvedValueOnce({ granted, canAskAgain } as Answer);

beforeEach(() => {
  jest.clearAllMocks();
  useAppStore.getState().reset();
  resetDemoSession();
});

it('explains why, and says the location stays on the phone', async () => {
  await renderRouter('./app', { initialUrl: '/location' });
  expect(await screen.findByText('Use your location?')).toBeOnTheScreen();
  expect(screen.getByText(/stays on this phone/)).toBeOnTheScreen();
  expect(unlabeledPressables()).toEqual([]);
});

it('follows the phone once permission is granted', async () => {
  answer(true);
  await renderRouter('./app', { initialUrl: '/location' });
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Use my location' }),
  );
  expect(screen).toHavePathname('/nearby');
  expect(locationMode()).toBe('device');
  expect(Location.watchPositionAsync).toHaveBeenCalled();
});

it('offers a full path by hand when permission is denied', async () => {
  answer(false);
  await renderRouter('./app', { initialUrl: '/location' });
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Use my location' }),
  );
  expect(
    await screen.findByText(
      'No problem. Pick the station nearest you instead.',
    ),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Continue' }).props.accessibilityState,
  ).toMatchObject({ disabled: true });
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Leimert Park' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(screen).toHavePathname('/nearby');
  expect(locationMode()).toBe('manual');
  expect(appLocation.current()).toEqual(
    START_AREAS.find((area) => area.id === 'leimert-park')!.location,
  );
  expect(
    await screen.findByText(/SoFi Stadium is|Kia Forum is/),
  ).toBeOnTheScreen();
});

it('points to Settings when the phone will not ask again', async () => {
  answer(false, false);
  await renderRouter('./app', { initialUrl: '/location' });
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Use my location' }),
  );
  expect(
    await screen.findByText(/You can turn it on in Settings/),
  ).toBeOnTheScreen();
});

it('lets people skip straight to picking', async () => {
  await renderRouter('./app', { initialUrl: '/location' });
  await fireEvent.press(
    await screen.findByRole('button', { name: 'Pick my area instead' }),
  );
  expect(ask).not.toHaveBeenCalled();
  expect(screen.getByText('Where are you starting from?')).toBeOnTheScreen();
  expect(screen.getAllByRole('checkbox')).toHaveLength(START_AREAS.length);
});
