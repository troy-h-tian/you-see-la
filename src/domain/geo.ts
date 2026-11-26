import type { LatLng } from './types';

/**
 * Walking estimates. Straight-line distance times a street factor, at an average walking pace.
 * These are estimates, so the UI always says "about N min".
 */
export const walkingConfig = {
  /** Streets are longer than the straight line between two points. */
  streetFactor: 1.3,
  /** Average walking pace in meters per minute (4.8 km/h). */
  metersPerMinute: 80,
} as const;

const EARTH_RADIUS_M = 6_371_008.8;

/** Great-circle distance in meters (haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Unrounded walking time in minutes, for sums that should only be rounded once. */
export function walkingMinutesExact(a: LatLng, b: LatLng): number {
  return (
    (distanceMeters(a, b) * walkingConfig.streetFactor) /
    walkingConfig.metersPerMinute
  );
}

/** Walking time in whole minutes, rounded up. */
export function walkingMinutes(a: LatLng, b: LatLng): number {
  return Math.ceil(walkingMinutesExact(a, b));
}
