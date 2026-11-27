// npm run data:check: validates the bundled data in src/data. Errors fail the run; warnings only print.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import {
  eventSchema,
  interestSchema,
  shopSchema,
  venueSchema,
} from '../src/data/schema';
import type { Shop } from '../src/domain/types';
import { CORRIDOR_BBOX } from './data/config';
import { shopRecordSchema, toPublicShop } from './data/lib/record';

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

function inBox(point: { lat: number; lng: number }) {
  return (
    point.lat >= CORRIDOR_BBOX.south &&
    point.lat <= CORRIDOR_BBOX.north &&
    point.lng >= CORRIDOR_BBOX.west &&
    point.lng <= CORRIDOR_BBOX.east
  );
}

function parseFile<T>(
  dir: string,
  file: string,
  schema: z.ZodType<T>,
  errors: string[],
): T[] {
  const parsed = z
    .array(schema)
    .safeParse(JSON.parse(readFileSync(join(dir, file), 'utf8')));
  if (parsed.success) return parsed.data;
  for (const issue of parsed.error.issues)
    errors.push(`${file} [${issue.path.join('.')}]: ${issue.message}`);
  return [];
}

function duplicates(file: string, ids: string[], errors: string[]) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) errors.push(`${file}: duplicate id "${id}"`);
    seen.add(id);
  }
}

export function validateData(dataDir: string, root: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const interests = parseFile(
    dataDir,
    'interests.json',
    interestSchema,
    errors,
  );
  const venues = parseFile(dataDir, 'venues.json', venueSchema, errors);
  const events = parseFile(dataDir, 'events.json', eventSchema, errors);
  const shops = parseFile(dataDir, 'shops.json', shopSchema, errors);

  duplicates(
    'interests.json',
    interests.map((item) => item.id),
    errors,
  );
  duplicates(
    'venues.json',
    venues.map((item) => item.id),
    errors,
  );
  duplicates(
    'events.json',
    events.map((item) => item.id),
    errors,
  );
  duplicates(
    'shops.json',
    shops.map((item) => item.id),
    errors,
  );

  const interestIds = new Set(interests.map((item) => item.id));
  const venueIds = new Set(venues.map((item) => item.id));

  for (const interest of interests) {
    if (!interest.name.es)
      warnings.push(`interest ${interest.id}: no Spanish name`);
  }
  for (const venue of venues) {
    if (!inBox(venue.location))
      errors.push(`venue ${venue.id}: coordinates are outside the corridor`);
  }
  for (const event of events) {
    if (!venueIds.has(event.venueId))
      errors.push(`event ${event.id}: unknown venue "${event.venueId}"`);
    if (!event.name.es) warnings.push(`event ${event.id}: no Spanish name`);
  }
  for (const shop of shops) {
    const label = `shop ${shop.id}`;
    if (/^fixture/i.test(shop.name))
      errors.push(
        `${label}: fixture shops must not ship in src/data/shops.json`,
      );
    if (!inBox(shop.location))
      errors.push(`${label}: coordinates are outside the corridor`);
    for (const interest of [shop.category, ...shop.interests]) {
      if (!interestIds.has(interest))
        errors.push(`${label}: unknown interest "${interest}"`);
    }
    if (!shop.source.osmId && !shop.source.lacityAccount) {
      errors.push(`${label}: source needs an osmId or a lacityAccount`);
    }
    if (shop.photo && !existsSync(join(root, shop.photo.asset))) {
      errors.push(`${label}: photo ${shop.photo.asset} is not on disk`);
    }
    if (!shop.hours) warnings.push(`${label}: hours not listed`);
    if (shop.ownersPick && !shop.ownersPick.es)
      warnings.push(`${label}: owner's pick has no Spanish text`);
  }
  if (shops.length < 15)
    warnings.push(`only ${shops.length} shops (aim for 15 or more)`);
  return { errors, warnings };
}

/** The full records the database is seeded from must be valid and match the bundled public shops. */
export function validateRecords(records: unknown, shops: unknown): string[] {
  const parsedRecords = z.array(shopRecordSchema).safeParse(records);
  if (!parsedRecords.success)
    return parsedRecords.error.issues.map(
      (issue) =>
        `supabase/seed/shops.json [${issue.path.join('.')}]: ${issue.message}`,
    );
  const bundled = new Map(
    z
      .array(shopSchema)
      .catch([])
      .parse(shops)
      .map((shop: Shop) => [shop.id, shop]),
  );
  const errors: string[] = [];
  for (const record of parsedRecords.data) {
    const shop = bundled.get(record.id);
    if (shop === undefined)
      errors.push(`shop ${record.id}: in supabase/seed/shops.json only`);
    else if (!isDeepStrictEqual(shop, toPublicShop(record)))
      errors.push(
        `shop ${record.id}: src/data/shops.json differs from its seed record; rerun npm run data:import`,
      );
    bundled.delete(record.id);
  }
  for (const id of bundled.keys())
    errors.push(
      `shop ${id}: in src/data/shops.json but not in supabase/seed/shops.json`,
    );
  return errors;
}

if (process.argv[1]?.endsWith('validate-data.ts')) {
  const dataDir = process.argv[2] ?? 'src/data';
  const { errors, warnings } = validateData(dataDir, process.cwd());
  const read = (path: string): unknown =>
    JSON.parse(readFileSync(path, 'utf8'));
  errors.push(
    ...validateRecords(
      read('supabase/seed/shops.json'),
      read(join(dataDir, 'shops.json')),
    ),
  );
  for (const warning of warnings) console.warn(`warning: ${warning}`);
  for (const error of errors) console.error(`error: ${error}`);
  console.log(
    `data:check: ${errors.length} errors, ${warnings.length} warnings`,
  );
  if (errors.length > 0) process.exit(1);
}
