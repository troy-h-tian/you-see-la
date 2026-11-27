// Rows as the database returns them (public_shops, events, venues), turned into the app's types.
// Each one is validated with the same schemas as the bundled JSON.
import { z } from 'zod';
import type { LA28Event, Shop, Venue } from '../domain/types';
import { eventSchema, shopSchema, venueSchema } from './schema';

const shopRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  neighborhood: z.string(),
  address: z.string(),
  lat: z.number(),
  lng: z.number(),
  category: z.string(),
  interests: z.array(z.string()),
  tags: z.array(z.string()),
  price_level: z.number().nullable(),
  hours: z.unknown(),
  owners_pick: z.unknown(),
  languages_spoken: z.array(z.string()),
  website: z.string().nullable(),
  photo: z.unknown(),
  base_score: z.number(),
  osm_id: z.string().nullable(),
  lacity_account: z.string().nullable(),
  retrieved_on: z.string(),
  reviewed: z.unknown(),
});

const eventRowSchema = z.object({
  id: z.string(),
  name: z.unknown(),
  venue_id: z.string(),
  starts_at: z.string(),
  is_demo: z.boolean(),
});

const venueRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  lat: z.number(),
  lng: z.number(),
});

export function fromShopRow(value: unknown): Shop {
  const row = shopRowSchema.parse(value);
  return shopSchema.parse({
    id: row.id,
    name: row.name,
    neighborhood: row.neighborhood,
    address: row.address,
    location: { lat: row.lat, lng: row.lng },
    category: row.category,
    interests: row.interests,
    tags: row.tags,
    priceLevel: row.price_level,
    hours: row.hours,
    ownersPick: row.owners_pick,
    languagesSpoken: row.languages_spoken,
    website: row.website,
    photo: row.photo,
    baseScore: row.base_score,
    source: {
      ...(row.osm_id === null ? {} : { osmId: row.osm_id }),
      ...(row.lacity_account === null
        ? {}
        : { lacityAccount: row.lacity_account }),
      retrievedOn: row.retrieved_on,
    },
    reviewed: row.reviewed,
  });
}

export function fromEventRow(value: unknown): LA28Event {
  const row = eventRowSchema.parse(value);
  return eventSchema.parse({
    id: row.id,
    name: row.name,
    venueId: row.venue_id,
    startsAt: row.starts_at,
    isDemo: row.is_demo,
  });
}

export function fromVenueRow(value: unknown): Venue {
  const row = venueRowSchema.parse(value);
  return venueSchema.parse({
    id: row.id,
    name: row.name,
    location: { lat: row.lat, lng: row.lng },
  });
}
