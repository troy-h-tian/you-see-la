// Talks to the owner functions in our Supabase project (supabase/migrations/*_owner_links.sql)
// through PostgREST, with the public anon key. The token is the owner's only credential.
import { z } from 'zod';
import type { Period, WeeklyHours } from './hours';
import { isLocale, type Locale } from './i18n';

export interface OwnerConfig {
  url: string;
  anonKey: string;
}

export type OwnerErrorKind =
  'invalid_link' | 'too_many_changes' | 'invalid' | 'hours_first' | 'network';

export class OwnerError extends Error {
  constructor(readonly kind: OwnerErrorKind) {
    super(kind);
  }
}

const periodSchema = z.object({ open: z.number(), close: z.number() });
const weekSchema = z.object({
  0: z.array(periodSchema),
  1: z.array(periodSchema),
  2: z.array(periodSchema),
  3: z.array(periodSchema),
  4: z.array(periodSchema),
  5: z.array(periodSchema),
  6: z.array(periodSchema),
});

export const ownerPageSchema = z.object({
  language: z
    .string()
    .transform((value): Locale => (isLocale(value) ? value : 'en')),
  today: z.string(),
  shop: z.object({
    id: z.string(),
    name: z.string(),
    neighborhood: z.string(),
    address: z.string(),
    hours: weekSchema.nullable(),
    specialDay: z
      .object({ date: z.string(), periods: z.array(periodSchema) })
      .nullable(),
    ownersPick: z.record(z.string(), z.string()).nullable(),
    hasPhoto: z.boolean(),
    published: z.boolean(),
  }),
  pending: z.array(
    z.object({ field: z.enum(['owners_pick', 'photo']), sentAt: z.string() }),
  ),
  week: z.object({
    since: z.string(),
    checkins: z.number(),
    added: z.number().nullable(),
    corridor: z.object({ shops: z.number(), checkins: z.number() }).nullable(),
  }),
});

export type OwnerPage = z.infer<typeof ownerPageSchema>;

export interface OwnerApi {
  page(): Promise<OwnerPage>;
  setHours(hours: WeeklyHours): Promise<void>;
  /** null goes back to the usual hours, [] closes for today. */
  setToday(periods: Period[] | null): Promise<void>;
  suggestPick(text: string): Promise<void>;
  addPhoto(jpeg: Blob): Promise<void>;
}

export interface ApiDeps {
  fetchImpl?: typeof fetch;
  sha256Hex?: (text: string) => Promise<string>;
  randomId?: () => string;
}

async function webSha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

const KNOWN: Record<string, OwnerErrorKind> = {
  invalid_link: 'invalid_link',
  too_many_changes: 'too_many_changes',
  hours_first: 'hours_first',
  invalid_hours: 'invalid',
  invalid_pick: 'invalid',
  invalid_photo: 'invalid',
};

async function errorFrom(response: Response): Promise<OwnerError> {
  try {
    const body = (await response.json()) as { message?: unknown };
    const kind =
      typeof body.message === 'string' ? KNOWN[body.message] : undefined;
    if (kind) return new OwnerError(kind);
  } catch {
    // A body that isn't JSON is a gateway or network problem.
  }
  return new OwnerError(response.status === 404 ? 'invalid_link' : 'network');
}

export function createOwnerApi(
  config: OwnerConfig,
  token: string,
  {
    fetchImpl = fetch,
    sha256Hex = webSha256Hex,
    randomId = () => crypto.randomUUID(),
  }: ApiDeps = {},
): OwnerApi {
  const base = config.url.replace(/\/+$/, '');
  const headers = {
    apikey: config.anonKey,
    Authorization: `Bearer ${config.anonKey}`,
  };

  async function send(url: string, init: RequestInit): Promise<Response> {
    let response: Response;
    try {
      response = await fetchImpl(url, init);
    } catch {
      throw new OwnerError('network');
    }
    if (!response.ok) throw await errorFrom(response);
    return response;
  }

  const rpc = (name: string, args: Record<string, unknown>) =>
    send(`${base}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token, ...args }),
    });

  return {
    async page() {
      const parsed = ownerPageSchema.safeParse(
        await (await rpc('owner_page', {})).json(),
      );
      if (!parsed.success) throw new OwnerError('network');
      return parsed.data;
    },
    async setHours(hours) {
      await rpc('owner_set_hours', { p_hours: hours });
    },
    async setToday(periods) {
      await rpc('owner_set_today', { p_periods: periods });
    },
    async suggestPick(text) {
      await rpc('owner_suggest_pick', { p_text: text });
    },
    async addPhoto(jpeg) {
      const path = `${await sha256Hex(token)}/${randomId()}.jpg`;
      await send(`${base}/storage/v1/object/owner-photos/${path}`, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'image/jpeg',
          'x-upsert': 'false',
        },
        body: jpeg,
      });
      await rpc('owner_add_photo', { p_path: path });
    },
  };
}
