// Runtime schemas for the bundled JSON. The checks at the bottom fail typecheck if these drift from src/domain/types.ts.
import { z } from 'zod';
import type {
  Interest,
  LA28Event,
  LatLng,
  Shop,
  Venue,
  WeeklyHours,
} from '../domain/types';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'expected an ISO date like 2026-11-26');

export const latLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const localizedTextSchema = z.object({
  en: z.string().min(1),
  es: z.string().min(1).optional(),
});

const periodSchema = z
  .object({
    open: z.number().int().min(0).max(1440),
    close: z.number().int().min(1).max(2880),
  })
  .refine((period) => period.close > period.open, 'close must be after open');

const daySchema = z.array(periodSchema);

export const weeklyHoursSchema = z.object({
  0: daySchema,
  1: daySchema,
  2: daySchema,
  3: daySchema,
  4: daySchema,
  5: daySchema,
  6: daySchema,
});

export const interestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  group: z.enum(['food', 'shopping', 'experiences']),
  name: localizedTextSchema,
  icon: z.string().min(1),
});

export const venueSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  location: latLngSchema,
});

export const eventSchema = z.object({
  id: z.string().min(1),
  name: localizedTextSchema,
  venueId: z.string().min(1),
  startsAt: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/,
      'expected an ISO time with offset',
    ),
  isDemo: z.boolean(),
});

export const shopSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  neighborhood: z.string().min(1),
  address: z.string().min(1),
  location: latLngSchema,
  category: z.string().min(1),
  interests: z.array(z.string().min(1)).min(1),
  tags: z.array(z.enum(['best-in-town', 'novel', 'family-owned'])),
  priceLevel: z
    .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)])
    .nullable(),
  hours: weeklyHoursSchema.nullable(),
  ownersPick: localizedTextSchema.nullable(),
  languagesSpoken: z.array(z.string().min(2)),
  website: z.url({ protocol: /^https?$/ }).nullable(),
  photo: z
    .object({
      asset: z.string().min(1),
      credit: z.string().min(1),
      permission: z.enum(['owner-provided', 'team-taken-with-consent']),
    })
    .nullable(),
  communityBoost: z.number().min(0).max(1),
  source: z.object({
    osmId: z.string().optional(),
    lacityAccount: z.string().optional(),
    retrievedOn: isoDate,
  }),
  reviewed: z.object({ by: z.string().min(1), on: isoDate }).nullable(),
});

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
function assertSame<T extends true>(value: T) {
  return value;
}
assertSame<Same<z.infer<typeof latLngSchema>, LatLng>>(true);
assertSame<Same<z.infer<typeof weeklyHoursSchema>, WeeklyHours>>(true);
assertSame<Same<z.infer<typeof interestSchema>, Interest>>(true);
assertSame<Same<z.infer<typeof venueSchema>, Venue>>(true);
assertSame<Same<z.infer<typeof eventSchema>, LA28Event>>(true);
assertSame<Same<z.infer<typeof shopSchema>, Shop>>(true);
