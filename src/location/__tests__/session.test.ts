import { START_AREAS } from '../areas';
import type { WatchPosition } from '../device';
import {
  appClock,
  appLocation,
  DEMO_ORIGIN,
  DEMO_START,
  demoLocation,
  locationMode,
  resetDemoSession,
  setDemoTime,
  setManualLocation,
  setPlanningDate,
  startDemoWalk,
  startDeviceLocation,
} from '../session';

const leimert = START_AREAS.find(
  (area) => area.id === 'leimert-park',
)!.location;
const phone = { lat: 33.9622, lng: -118.3527 };

afterEach(() => resetDemoSession());

it('starts in demo mode, on the demo walk and clock', () => {
  expect(locationMode()).toBe('demo');
  expect(appLocation.current()).toEqual(DEMO_ORIGIN);
  expect(appClock.now()).toEqual(DEMO_START);
});

it('moves listeners from source to source as the mode changes', () => {
  let send: ((position: typeof phone) => void) | null = null;
  const watch: WatchPosition = (onPosition) => {
    send = onPosition;
    return Promise.resolve({ remove: () => {} });
  };
  const seen: { lat: number; lng: number }[] = [];
  const stop = appLocation.subscribe((position) => seen.push(position));

  setManualLocation(leimert);
  expect(locationMode()).toBe('manual');
  expect(appLocation.current()).toEqual(leimert);

  startDeviceLocation(leimert, watch);
  send!(phone);
  expect(appLocation.current()).toEqual(phone);

  demoLocation.step();
  expect(seen.at(-1)).toEqual(phone);

  startDemoWalk();
  expect(appLocation.current()).toEqual(demoLocation.current());
  expect(seen).toEqual([leimert, leimert, phone, demoLocation.current()]);
  stop();
});

it('shares the event clock across location sources and resets it with the session', () => {
  setManualLocation(leimert);
  setPlanningDate('2028-07-24T01:00:00Z');
  const noon = new Date('2028-07-23T12:00:00-07:00');
  expect(appClock.now()).toEqual(noon);

  startDeviceLocation(phone);
  expect(appClock.now()).toEqual(noon);
  setDemoTime(new Date('2028-07-23T15:00:00-07:00'));
  startDemoWalk();
  expect(appClock.now()).toEqual(new Date('2028-07-23T15:00:00-07:00'));

  resetDemoSession();
  expect(appClock.now()).toEqual(DEMO_START);
});
