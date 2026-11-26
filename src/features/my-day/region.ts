import type { LatLng } from '@/domain/types';

/** Extra room around the points, as a share of their span, so markers don't sit on the edge. */
const PADDING = 0.4;
/** Smallest span in degrees (about 1 km), so a single point isn't shown at street-corner zoom. */
const MIN_DELTA = 0.01;

/** A map region that fits every point. */
export function regionFor(points: readonly LatLng[]) {
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const [south, north] = [Math.min(...lats), Math.max(...lats)];
  const [west, east] = [Math.min(...lngs), Math.max(...lngs)];
  return {
    latitude: (south + north) / 2,
    longitude: (west + east) / 2,
    latitudeDelta: Math.max((north - south) * (1 + PADDING), MIN_DELTA),
    longitudeDelta: Math.max((east - west) * (1 + PADDING), MIN_DELTA),
  };
}
