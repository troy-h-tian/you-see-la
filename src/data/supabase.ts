// Reads shops, events and venues from Supabase (PostgREST over fetch), behind the same Repository
// interface as the bundled JSON. Each good response is cached on the phone; when the network fails
// the app uses that cache, and before any cache exists, the bundled JSON.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Repository } from './repository';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/** The project URL and anon key from the environment, or null when either is missing. */
export function supabaseConfig(): SupabaseConfig | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  return url && anonKey ? { url: url.replace(/\/+$/, ''), anonKey } : null;
}

export const REQUEST_TIMEOUT_MS = 6000;

export interface RemoteOptions<T extends { id: string }> {
  config: SupabaseConfig;
  /** The PostgREST path after /rest/v1/, with its query. */
  path: string;
  /** Names the cache entry. */
  cacheKey: string;
  fromRow: (row: unknown) => T;
  fallback: Repository<T>;
  fetchImpl?: typeof fetch;
}

async function fetchRows(
  { config, path }: { config: SupabaseConfig; path: string },
  fetchImpl: typeof fetch,
): Promise<unknown[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(`${config.url}/rest/v1/${path}`, {
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error('expected an array');
    return rows;
  } finally {
    clearTimeout(timer);
  }
}

async function readCache(key: string): Promise<unknown[] | null> {
  try {
    const text = await AsyncStorage.getItem(key);
    const rows: unknown = text === null ? null : JSON.parse(text);
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

async function writeCache(key: string, rows: unknown[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(rows));
  } catch {
    // A full or unavailable store only costs the offline copy.
  }
}

/** Loads once per launch. Any bad row rejects the whole response, so a half-valid list is never shown. */
export function createRemoteRepository<T extends { id: string }>(
  options: RemoteOptions<T>,
): Repository<T> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const key = `you-see-la:cache:${options.cacheKey}`;
  let loading: Promise<Map<string, T>> | null = null;

  const toMap = (records: T[]) =>
    new Map(records.map((record) => [record.id, record]));

  const load = async (): Promise<Map<string, T>> => {
    try {
      const rows = await fetchRows(options, fetchImpl);
      const records = rows.map(options.fromRow);
      await writeCache(key, rows);
      return toMap(records);
    } catch {
      const cached = await readCache(key);
      if (cached) {
        try {
          return toMap(cached.map(options.fromRow));
        } catch {
          // An old cache that no longer validates falls through to the bundled data.
        }
      }
      return toMap(await options.fallback.getAll());
    }
  };
  const records = () => (loading ??= load());

  return {
    async getAll() {
      return [...(await records()).values()];
    },
    async getById(id) {
      return (await records()).get(id) ?? null;
    },
    async getByIds(ids) {
      const map = await records();
      return ids.flatMap((id) => {
        const record = map.get(id);
        return record ? [record] : [];
      });
    },
  };
}
