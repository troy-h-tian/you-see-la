// The demo session: one simulated clock and one simulated walk shared by every screen.
// Screens read them through useNow() and useCurrentLocation() so they re-render when the demo moves.
import { useSyncExternalStore } from 'react';
import { SimulatedClock } from '../domain/clock';
import type { LatLng } from '../domain/types';
import { SimulatedLocationSource, type PathPoint } from './simulated';

/** Noon on the demo event's day, Los Angeles time. */
export const DEMO_START = new Date('2028-07-22T12:00:00-07:00');

/** Approximately Hyde Park station on the K Line (Crenshaw Blvd at Slauson Ave). */
export const DEMO_ORIGIN: LatLng = { lat: 33.9887, lng: -118.3309 };

/** Approximately SoFi Stadium. The walk heads there in 20 steps, one a minute. */
const DEMO_DESTINATION: LatLng = { lat: 33.9535, lng: -118.3392 };

export const DEMO_PATH: PathPoint[] = Array.from({ length: 21 }, (_, step) => ({
  position: {
    lat:
      DEMO_ORIGIN.lat + ((DEMO_DESTINATION.lat - DEMO_ORIGIN.lat) * step) / 20,
    lng:
      DEMO_ORIGIN.lng + ((DEMO_DESTINATION.lng - DEMO_ORIGIN.lng) * step) / 20,
  },
  offsetSeconds: step * 60,
}));

export const demoClock = new SimulatedClock(DEMO_START);
export const demoLocation = new SimulatedLocationSource(DEMO_PATH);

const clockListeners = new Set<() => void>();

function notifyClock() {
  for (const listener of clockListeners) listener();
}

export function setDemoTime(time: Date): void {
  demoClock.set(time);
  notifyClock();
}

export function advanceDemoTime(minutes: number): void {
  demoClock.advance(minutes);
  notifyClock();
}

/** Puts the clock and the walk back at the start of the demo. */
export function resetDemoSession(): void {
  demoLocation.reset();
  setDemoTime(DEMO_START);
}

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  return () => {
    clockListeners.delete(listener);
  };
}

const readClock = () => demoClock.now().getTime();

/** The simulated time, re-rendering when the demo sets or advances it. */
export function useNow(): Date {
  return new Date(useSyncExternalStore(subscribeClock, readClock, readClock));
}

const readLocation = () => demoLocation.current();
const subscribeLocation = (listener: () => void) =>
  demoLocation.subscribe(listener);

/** The simulated position, re-rendering on every step of the walk. */
export function useCurrentLocation(): LatLng {
  return useSyncExternalStore(subscribeLocation, readLocation, readLocation);
}
