import type { LatLng } from '@/domain/types';

/**
 * Walking directions in the phone's own maps app: Apple Maps on iOS, Google Maps elsewhere.
 * Both are plain links that need no key.
 */
export function directionsUrl(platform: string, destination: LatLng): string {
  const point = `${destination.lat},${destination.lng}`;
  return platform === 'ios'
    ? `https://maps.apple.com/?daddr=${point}&dirflg=w`
    : `https://www.google.com/maps/dir/?api=1&destination=${point}&travelmode=walking`;
}
