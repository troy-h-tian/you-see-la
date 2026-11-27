// Where the visitor is and what time it is, shared by every screen. Three modes:
// - demo: the simulated walk and clock (the default, and what the demo controls drive)
// - device: the phone's location, foreground only, and the real clock
// - manual: an area the visitor picked, and the real clock
// Screens read them through useNow() and useCurrentLocation() so they re-render when either moves.
// Nothing here is stored: the mode and any position last only while the app runs.
import { useSyncExternalStore } from 'react';
import { type Clock, SimulatedClock, SystemClock } from '../domain/clock';
import type { LatLng } from '../domain/types';
import {
  DeviceLocationSource,
  ManualLocationSource,
  type WatchPosition,
} from './device';
import type { LocationSource } from './LocationSource';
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

export type LocationMode = 'demo' | 'device' | 'manual';

let mode: LocationMode = 'demo';
let device: DeviceLocationSource | null = null;
const manual = new ManualLocationSource(DEMO_ORIGIN);
const systemClock = new SystemClock();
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
  notifyClock();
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

/** Back to the simulated walk and clock, for the demo. */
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

/** The demo clock in demo mode, the real one otherwise. */
export const appClock: Clock = {
  now: () => (mode === 'demo' ? demoClock.now() : systemClock.now()),
};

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
  setDemoTime(DEMO_START);
}

/** How often screens see the real clock move. */
const TICK_MS = 30_000;
let ticker: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  ticker ??= setInterval(notifyClock, TICK_MS);
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && ticker) {
      clearInterval(ticker);
      ticker = null;
    }
  };
}

/** The demo time, or the real time to the minute, so a render sees one stable value. */
const readClock = () =>
  mode === 'demo'
    ? demoClock.now().getTime()
    : Math.floor(systemClock.now().getTime() / 60_000) * 60_000;

/** The current time, re-rendering when the demo moves it or the real minute changes. */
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
