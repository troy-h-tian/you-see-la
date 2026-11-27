// Sends an event to our own Supabase project's record_event function. It is fire and forget:
// a failed request is dropped, never retried or stored, and never shown to the visitor.
import { supabaseConfig, type SupabaseConfig } from '@/data/supabase';
import { demoEnabled } from '@/features/demo/flag';
import { dailyInstallHash } from '@/features/shop/checkin';
import { appClock } from '@/location/session';
import { eventPayload, type AppEvent } from './events';

export interface TrackerOptions {
  config: SupabaseConfig | null;
  /** Off in development and demo builds, so rehearsals don't count as pilot visitors. */
  enabled: boolean;
  installHash?: (at: Date) => Promise<string>;
  now?: () => Date;
  fetchImpl?: typeof fetch;
}

export type Track = (event: AppEvent) => Promise<void>;

export function createTracker({
  config,
  enabled,
  installHash = dailyInstallHash,
  now = () => appClock.now(),
  fetchImpl = fetch,
}: TrackerOptions): Track {
  return async (event) => {
    if (!enabled || !config) return;
    try {
      const body = eventPayload(event, await installHash(now()));
      await fetchImpl(`${config.url}/rest/v1/rpc/record_event`, {
        method: 'POST',
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch {
      // Counting is never worth bothering the visitor about.
    }
  };
}

export const track: Track = createTracker({
  config: supabaseConfig(),
  enabled: !demoEnabled,
});

const recommended = new Set<string>();

/** A shop counts as recommended once per launch, however often My Day re-renders. */
export function trackRecommended(
  shopIds: readonly string[],
  send: Track = track,
) {
  for (const shopId of shopIds) {
    if (recommended.has(shopId)) continue;
    recommended.add(shopId);
    void send({ name: 'stop_recommended', shopId });
  }
}
