// "I went": tells the backend a visitor reached a shop, through the record_checkin function.
// The request carries the shop id and a hash that changes every day, never a position. The
// position only decides, on the phone, whether the button is on.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import type { SupabaseConfig } from '@/data/supabase';

/** The button turns on this close to the shop. */
export const CHECKIN_RADIUS_METERS = 150;

const INSTALL_KEY = 'you-see-la:install-id';

export type CheckinResult = 'recorded' | 'already' | 'failed';

/** The Los Angeles calendar day, as YYYY-MM-DD. */
export function losAngelesDay(at: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at);
}

/** A random id made once per install. It never leaves the phone; only its daily hash does. */
async function installId(): Promise<string> {
  const saved = await AsyncStorage.getItem(INSTALL_KEY).catch(() => null);
  if (saved) return saved;
  const id = Crypto.randomUUID();
  await AsyncStorage.setItem(INSTALL_KEY, id).catch(() => undefined);
  return id;
}

/** sha256 of the install id and the day, so check-ins on different days can't be linked. */
export async function dailyInstallHash(at: Date): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${await installId()}:${losAngelesDay(at)}`,
  );
}

export async function recordCheckin(
  shopId: string,
  at: Date,
  config: SupabaseConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<CheckinResult> {
  try {
    const response = await fetchImpl(
      `${config.url}/rest/v1/rpc/record_checkin`,
      {
        method: 'POST',
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          p_shop_id: shopId,
          p_install_hash: await dailyInstallHash(at),
        }),
      },
    );
    if (!response.ok) return 'failed';
    return (await response.json()) === true ? 'recorded' : 'already';
  } catch {
    return 'failed';
  }
}
