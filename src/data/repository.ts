// Read access to shop, event and venue data. Screens go through these interfaces only. With a
// Supabase URL and anon key in the environment the data comes from Supabase, with the bundled JSON
// as the offline fallback; without them, from the bundled JSON alone.
import { z } from 'zod';
import { isDemoBuild } from '../features/demo/flag';
import type { Interest, LA28Event, Shop, Venue } from '../domain/types';
import eventsJson from './events.json';
import interestsJson from './interests.json';
import { fromEventRow, fromShopRow, fromVenueRow } from './rows';
import { eventSchema, interestSchema, shopSchema, venueSchema } from './schema';
import shopsJson from './shops.json';
import { createRemoteRepository, supabaseConfig } from './supabase';
import venuesJson from './venues.json';

export interface Repository<T extends { id: string }> {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  /** Returns the records that exist, in the order of `ids`. Unknown ids are skipped. */
  getByIds(ids: readonly string[]): Promise<T[]>;
}

export type ShopRepository = Repository<Shop>;
export type EventRepository = Repository<LA28Event>;
export type VenueRepository = Repository<Venue>;
export type InterestRepository = Repository<Interest>;

export function createJsonRepository<T extends { id: string }>(
  label: string,
  schema: z.ZodType<T>,
  json: unknown,
): Repository<T> {
  let cache: Map<string, T> | null = null;
  const load = () => {
    if (!cache) {
      const parsed = z.array(schema).safeParse(json);
      if (!parsed.success)
        throw new Error(
          `Bundled ${label} data is invalid: ${parsed.error.message}`,
        );
      cache = new Map(parsed.data.map((record) => [record.id, record]));
    }
    return cache;
  };
  return {
    async getAll() {
      return [...load().values()];
    },
    async getById(id) {
      return load().get(id) ?? null;
    },
    async getByIds(ids) {
      const records = load();
      return ids.flatMap((id) => {
        const record = records.get(id);
        return record ? [record] : [];
      });
    },
  };
}

const bundledShops = createJsonRepository('shop', shopSchema, shopsJson);
const bundledEvents = createJsonRepository('event', eventSchema, eventsJson);
const bundledVenues = createJsonRepository('venue', venueSchema, venuesJson);
const config = isDemoBuild ? null : supabaseConfig();

export const shopRepository: ShopRepository = config
  ? createRemoteRepository({
      config,
      path: 'public_shops?select=*&order=id',
      cacheKey: 'shops',
      fromRow: fromShopRow,
      fallback: bundledShops,
    })
  : bundledShops;
export const eventRepository: EventRepository = config
  ? createRemoteRepository({
      config,
      path: 'events?select=*&order=starts_at',
      cacheKey: 'events',
      fromRow: fromEventRow,
      fallback: bundledEvents,
    })
  : bundledEvents;
export const venueRepository: VenueRepository = config
  ? createRemoteRepository({
      config,
      path: 'venues?select=*&order=id',
      cacheKey: 'venues',
      fromRow: fromVenueRow,
      fallback: bundledVenues,
    })
  : bundledVenues;
export const interestRepository: InterestRepository = createJsonRepository(
  'interest',
  interestSchema,
  interestsJson,
);
