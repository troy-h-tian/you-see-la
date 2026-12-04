// The visitor's location source and simulated planning clock, shared by every screen.
// Picking a station or using GPS changes the location, not the clock.
// Neither is persisted between launches.
import { useSyncExternalStore } from 'react';
import { type Clock, SimulatedClock } from '../domain/clock';
import { noonInLosAngeles } from '../domain/hours';
import type { LatLng } from '../domain/types';
import {
  DeviceLocationSource,
  ManualLocationSource,
  type WatchPosition,
} from './device';
import type { LocationSource } from './LocationSource';
import { SimulatedLocationSource } from './simulated';

import { DEMO_ORIGIN, DEMO_START, walkPath } from '@/features/demo/script';

export { DEMO_ORIGIN, DEMO_START };

/** The initial walk, before the demo script has loaded its alert shop. */
const DEMO_DESTINATION: LatLng = { lat: 33.9535, lng: -118.3392 };
export const DEMO_PATH = walkPath([DEMO_ORIGIN, DEMO_DESTINATION]);

export const demoClock = new SimulatedClock(DEMO_START);
export const appClock: Clock = demoClock;
export const demoLocation = new SimulatedLocationSource(DEMO_PATH);

export type LocationMode = 'demo' | 'device' | 'manual';

let mode: LocationMode = 'demo';
let device: DeviceLocationSource | null = null;
const manual = new ManualLocationSource(DEMO_ORIGIN);
let defaultTime = DEMO_START;
const modeListeners = new Set<() => void>();
const clockListeners = new Set<() => void>();

function activeSource(): LocationSource {
  if (mode === 'device' && device) return device;
  if (mode === 'manual') return manual;
  return demoLocation;
}

function setMode(next: LocationMode) {
  mode = next;
  for (const listener of [...modeListeners]) listener();
}

/** Follows the phone's location. Until the first fix it reports `fallback`. */
export function startDeviceLocation(
  fallback: LatLng = DEMO_ORIGIN,
  watch?: WatchPosition,
): void {
  device = new DeviceLocationSource(fallback, watch);
  setMode('device');
}

/** Uses a place the visitor picked instead of their location. */
export function setManualLocation(position: LatLng): void {
  manual.set(position);
  setMode('manual');
}

/** Back to the simulated walk, without changing the clock. */
export function startDemoWalk(): void {
  if (mode !== 'demo') setMode('demo');
}

export function locationMode(): LocationMode {
  return mode;
}

/** The position every screen and the nearby alert use, whatever the mode. */
export const appLocation: LocationSource = {
  current: () => activeSource().current(),
  subscribe(listener) {
    let stop = activeSource().subscribe(listener);
    const onMode = () => {
      stop();
      stop = activeSource().subscribe(listener);
      listener(activeSource().current());
    };
    modeListeners.add(onMode);
    return () => {
      modeListeners.delete(onMode);
      stop();
    };
  },
};

/** Starts a new ticket at noon, or restores the rehearsal date without a ticket. */
export function setPlanningDate(startsAt?: string): void {
  defaultTime = startsAt ? noonInLosAngeles(new Date(startsAt)) : DEMO_START;
  setDemoTime(defaultTime);
}

export function planningNoon(): Date {
  return new Date(defaultTime.getTime());
}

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

/** Puts the clock and the walk back at the start of the demo, in demo mode. */
export function resetDemoSession(): void {
  demoLocation.reset();
  device = null;
  setMode('demo');
  setPlanningDate();
}

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  return () => clockListeners.delete(listener);
}

const readClock = () => appClock.now().getTime();

/** The planning time, re-rendering when the simulated clock moves. */
export function useNow(): Date {
  return new Date(useSyncExternalStore(subscribeClock, readClock, readClock));
}

const readLocation = () => appLocation.current();
const subscribeLocation = (listener: () => void) =>
  appLocation.subscribe(listener);

/** The visitor's position, re-rendering whenever it or the mode changes. */
export function useCurrentLocation(): LatLng {
  return useSyncExternalStore(subscribeLocation, readLocation, readLocation);
}

function subscribeMode(listener: () => void) {
  modeListeners.add(listener);
  return () => {
    modeListeners.delete(listener);
  };
}

export function useLocationMode(): LocationMode {
  return useSyncExternalStore(subscribeMode, locationMode, locationMode);
}
