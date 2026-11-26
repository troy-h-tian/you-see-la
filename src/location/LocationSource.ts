import type { LatLng } from '../domain/types';

/** Where the visitor is. The POC only uses the simulated source. */
export interface LocationSource {
  current(): LatLng;
  /** Calls `listener` on every position change. Returns a function that stops listening. */
  subscribe(listener: (position: LatLng) => void): () => void;
}

/** Placeholder for the MVP. Real GPS is out of scope for the POC. */
export class DeviceLocationSource implements LocationSource {
  current(): LatLng {
    throw new Error('DeviceLocationSource is not in POC');
  }

  subscribe(): () => void {
    throw new Error('DeviceLocationSource is not in POC');
  }
}
