// Read access to the bundled data. Screens go through these interfaces so the MVP can swap in Supabase.
import { z } from 'zod';
import type { Interest, LA28Event, Shop, Venue } from '../domain/types';
import eventsJson from './events.json';
import interestsJson from './interests.json';
import { eventSchema, interestSchema, shopSchema, venueSchema } from './schema';
import shopsJson from './shops.json';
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

export const shopRepository: ShopRepository = createJsonRepository(
  'shop',
  shopSchema,
  shopsJson,
);
export const eventRepository: EventRepository = createJsonRepository(
  'event',
  eventSchema,
  eventsJson,
);
export const venueRepository: VenueRepository = createJsonRepository(
  'venue',
  venueSchema,
  venuesJson,
);
export const interestRepository: InterestRepository = createJsonRepository(
  'interest',
  interestSchema,
  interestsJson,
);
