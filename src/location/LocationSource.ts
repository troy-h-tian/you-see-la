import type { LatLng } from '../domain/types';

/** Where the visitor is: the phone's location, an area they picked, or the demo walk. */
export interface LocationSource {
  current(): LatLng;
  /** Calls `listener` on every position change. Returns a function that stops listening. */
  subscribe(listener: (position: LatLng) => void): () => void;
}
