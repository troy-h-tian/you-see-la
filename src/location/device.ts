// The phone's own location, foreground only. Positions live in memory while the app runs and are
// never stored or sent anywhere (docs/PRIVACY.md).
import * as Location from 'expo-location';
import type { LatLng } from '../domain/types';
import type { LocationSource } from './LocationSource';

export type WatchPosition = (
  onPosition: (position: LatLng) => void,
) => Promise<{ remove(): void }>;

export const watchDevicePosition: WatchPosition = (onPosition) =>
  Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      distanceInterval: 10,
      timeInterval: 5000,
    },
    (reading) =>
      onPosition({
        lat: reading.coords.latitude,
        lng: reading.coords.longitude,
      }),
  );

export type PermissionResult = 'granted' | 'denied' | 'blocked';

/** Asks for foreground location. "blocked" means the phone won't ask again: only Settings can change it. */
export async function requestLocationPermission(): Promise<PermissionResult> {
  try {
    const response = await Location.requestForegroundPermissionsAsync();
    if (response.granted) return 'granted';
    return response.canAskAgain ? 'denied' : 'blocked';
  } catch {
    return 'denied';
  }
}

/** Watches the phone only while someone is listening, and reports `fallback` until the first fix. */
export class DeviceLocationSource implements LocationSource {
  private position: LatLng;
  private readonly listeners = new Set<(position: LatLng) => void>();
  private watching: Promise<{ remove(): void } | null> | null = null;

  constructor(
    fallback: LatLng,
    private readonly watch: WatchPosition = watchDevicePosition,
  ) {
    this.position = fallback;
  }

  current(): LatLng {
    return this.position;
  }

  subscribe(listener: (position: LatLng) => void): () => void {
    this.listeners.add(listener);
    if (!this.watching) this.start();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stop();
    };
  }

  private start() {
    this.watching = this.watch((position) => {
      this.position = position;
      for (const listener of this.listeners) listener(position);
    }).catch(() => null);
  }

  private stop() {
    const watching = this.watching;
    this.watching = null;
    void watching?.then((subscription) => subscription?.remove());
  }
}

/** A fixed place, for visitors who'd rather pick their area than share their location. */
export class ManualLocationSource implements LocationSource {
  private readonly listeners = new Set<(position: LatLng) => void>();

  constructor(private position: LatLng) {}

  current(): LatLng {
    return this.position;
  }

  set(position: LatLng): void {
    this.position = position;
    for (const listener of this.listeners) listener(position);
  }

  subscribe(listener: (position: LatLng) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
