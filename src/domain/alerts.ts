import { distanceMeters } from './geo';
import { openStatusAt } from './hours';
import type { InterestId, LatLng, Shop } from './types';

export const alertConfig = {
  /** A shop this close to the visitor can trigger the nearby alert. */
  radiusMeters: 120,
  /** At most one alert in this many minutes. */
  minGapMinutes: 10,
} as const;

export interface AlertState {
  interests: readonly InterestId[];
  plannedShopIds: readonly string[];
  /** Shops that have already alerted. Each shop alerts once. */
  alertsShown: readonly string[];
  /** ISO time of the last alert, or null. */
  lastAlertAt: string | null;
}

/**
 * The nearest shop that should trigger the nearby alert now, or null.
 * A shop qualifies within radiusMeters when it matches an interest, isn't planned, hasn't alerted,
 * and isn't known to be closed (unknown hours still count). Alerts are at least minGapMinutes apart.
 */
export function shouldAlert(
  position: LatLng,
  now: Date,
  shops: readonly Shop[],
  state: AlertState,
): Shop | null {
  if (state.lastAlertAt) {
    const since = now.getTime() - new Date(state.lastAlertAt).getTime();
    if (since < alertConfig.minGapMinutes * 60_000) return null;
  }
  let best: { shop: Shop; distance: number } | null = null;
  for (const shop of shops) {
    if (
      state.alertsShown.includes(shop.id) ||
      state.plannedShopIds.includes(shop.id)
    )
      continue;
    if (!shop.interests.some((id) => state.interests.includes(id))) continue;
    if (openStatusAt(shop.hours, now) === 'closed') continue;
    const distance = distanceMeters(position, shop.location);
    if (distance > alertConfig.radiusMeters) continue;
    if (
      !best ||
      distance < best.distance ||
      (distance === best.distance && shop.id < best.shop.id)
    ) {
      best = { shop, distance };
    }
  }
  return best?.shop ?? null;
}
