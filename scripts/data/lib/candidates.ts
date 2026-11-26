// Pure, deterministic build of data/candidates.csv from the raw OSM and LA City downloads.
import type { WeeklyHours } from '../../../src/domain/types';
import {
  CHAIN_ADDRESS_COUNT,
  CORRIDOR_BBOX,
  KEEP_MAX,
  KEEP_MIN,
  MAIN_STRIPS,
  MATCH_DISTANCE_M,
  NEIGHBORHOODS,
  SPREAD_BANDS,
} from '../config';
import { interestsFor } from './categories';
import { formatHours, parseOsmHours } from './hours';
import { distanceM, normalizeName, slug } from './normalize';

export const CANDIDATE_COLUMNS = [
  'id',
  'name',
  'category',
  'interests',
  'neighborhood',
  'lat',
  'lng',
  'address',
  'hours',
  'raw_hours',
  'website',
  'phone',
  'osm_id',
  'lacity_account',
  'retrieved_on',
  'since',
  'tags',
  'languages',
  'price_level',
  'boost',
  'keep',
  'drop_reason',
  'notes',
] as const;

export type CandidateRow = Record<(typeof CANDIDATE_COLUMNS)[number], string>;

export interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface LacityBusiness {
  account: string;
  names: string[];
  address: string;
  location: { lat: number; lng: number } | null;
  startDate: string;
}

export type DropReason =
  | 'outside-corridor'
  | 'no-name'
  | 'chain-brand-tag'
  | 'chain-denylist'
  | 'chain-multi-location'
  | 'no-matching-interest'
  | 'no-address'
  | 'not-selected';

export interface BuildSummary {
  osmFetched: number;
  lacityFetched: number;
  matched: number;
  kept: number;
  keptWithHours: number;
  dropped: Partial<Record<DropReason, number>>;
  loosened: string[];
}

export function inCorridor(point: { lat: number; lng: number }): boolean {
  return (
    point.lat >= CORRIDOR_BBOX.south &&
    point.lat <= CORRIDOR_BBOX.north &&
    point.lng >= CORRIDOR_BBOX.west &&
    point.lng <= CORRIDOR_BBOX.east
  );
}

/** Reads a Socrata point, either "POINT (lng lat)" or "(lat, lng)". */
function parsePoint(
  text: string | undefined,
): { lat: number; lng: number } | null {
  if (!text) return null;
  const wkt = /POINT\s*\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s*\)/i.exec(text);
  if (wkt) return { lat: Number(wkt[2]), lng: Number(wkt[1]) };
  const pair = /\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)/.exec(text);
  if (pair) return { lat: Number(pair[1]), lng: Number(pair[2]) };
  return null;
}

export function readLacity(
  rows: readonly Record<string, string>[],
): LacityBusiness[] {
  return rows.map((row) => ({
    account: row.location_account ?? '',
    names: [row.business_name, row.dba_name].filter((name): name is string =>
      Boolean(name && name.trim()),
    ),
    address: (row.street_address ?? '').trim(),
    location: parsePoint(row.location_1 ?? row.location),
    startDate: (row.location_start_date ?? '').slice(0, 10),
  }));
}

export function readChainList(text: string): Set<string> {
  return new Set(
    text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map(normalizeName),
  );
}

/** Normalized names that appear at `threshold` or more distinct LA City addresses. */
export function multiLocationNames(
  businesses: readonly LacityBusiness[],
  threshold: number,
): Set<string> {
  const addresses = new Map<string, Set<string>>();
  for (const business of businesses) {
    for (const name of business.names) {
      const key = normalizeName(name);
      if (!key) continue;
      const set = addresses.get(key) ?? new Set<string>();
      set.add(normalizeName(business.address));
      addresses.set(key, set);
    }
  }
  return new Set(
    [...addresses]
      .filter(([, set]) => set.size >= threshold)
      .map(([name]) => name),
  );
}

/** The LA City record with the same normalized name within MATCH_DISTANCE_M, nearest first. */
export function findMatch(
  name: string,
  point: { lat: number; lng: number },
  businesses: readonly LacityBusiness[],
): LacityBusiness | null {
  const key = normalizeName(name);
  let best: { business: LacityBusiness; distance: number } | null = null;
  for (const business of businesses) {
    if (
      !business.location ||
      !business.names.some((candidate) => normalizeName(candidate) === key)
    )
      continue;
    const distance = distanceM(point, business.location);
    if (distance < MATCH_DISTANCE_M && (!best || distance < best.distance))
      best = { business, distance };
  }
  return best?.business ?? null;
}

function osmAddress(tags: Record<string, string>): string {
  const street = [tags['addr:housenumber'], tags['addr:street']]
    .filter(Boolean)
    .join(' ');
  if (!street) return '';
  return [street, tags['addr:city']].filter(Boolean).join(', ');
}

function nearestNeighborhood(point: { lat: number; lng: number }): string {
  let best: { name: string; distance: number } = {
    name: NEIGHBORHOODS[0].name,
    distance: Infinity,
  };
  for (const place of NEIGHBORHOODS) {
    const distance = distanceM(point, place);
    if (distance < best.distance) best = { name: place.name, distance };
  }
  return best.name;
}

function onMainStrip(address: string): boolean {
  const street = normalizeName(address);
  return MAIN_STRIPS.some((strip) => new RegExp(`\\b${strip}\\b`).test(street));
}

/**
 * Community boost rubric (docs/DATA.md). Uses only fields the pipeline has:
 * +0.4 no website on record, +0.4 not on a main commercial strip, +0.2 no hours on OpenStreetMap.
 * Shops reaching this point have already passed the chain filters.
 */
export function communityBoost(input: {
  website: string;
  address: string;
  hours: WeeklyHours | null;
}): number {
  let boost = 0;
  if (!input.website) boost += 0.4;
  if (input.address && !onMainStrip(input.address)) boost += 0.4;
  if (input.hours === null) boost += 0.2;
  return Math.round(boost * 10) / 10;
}

function languagesFrom(tags: Record<string, string>): string[] {
  return Object.keys(tags)
    .filter(
      (key) =>
        /^language:[a-z]{2,3}$/.test(key) &&
        ['yes', 'main'].includes(tags[key] ?? ''),
    )
    .map((key) => key.slice('language:'.length))
    .sort();
}

function emptyRow(): CandidateRow {
  return Object.fromEntries(
    CANDIDATE_COLUMNS.map((column) => [column, '']),
  ) as CandidateRow;
}

interface Eligible {
  row: CandidateRow;
  lat: number;
  hasHours: boolean;
}

/** Spread picks across north-south bands, preferring rows with hours, then by id. */
function select(eligible: Eligible[]): Set<string> {
  const span = (CORRIDOR_BBOX.north - CORRIDOR_BBOX.south) / SPREAD_BANDS;
  const bands: Eligible[][] = Array.from({ length: SPREAD_BANDS }, () => []);
  for (const item of eligible) {
    const index = Math.min(
      SPREAD_BANDS - 1,
      Math.max(0, Math.floor((item.lat - CORRIDOR_BBOX.south) / span)),
    );
    bands[index]!.push(item);
  }
  for (const band of bands) {
    band.sort(
      (a, b) =>
        Number(b.hasHours) - Number(a.hasHours) ||
        a.row.id.localeCompare(b.row.id),
    );
  }
  const picked = new Set<string>();
  for (
    let round = 0;
    picked.size < Math.min(KEEP_MAX, eligible.length);
    round += 1
  ) {
    for (const band of bands) {
      const item = band[round];
      if (item && picked.size < KEEP_MAX) picked.add(item.row.id);
    }
  }
  return picked;
}

export function buildCandidates(input: {
  osm: readonly OsmElement[];
  lacity: readonly Record<string, string>[];
  chains: string;
  retrievedOn: string;
}): { rows: CandidateRow[]; summary: BuildSummary } {
  const businesses = readLacity(input.lacity);
  const denylist = readChainList(input.chains);
  const summary: BuildSummary = {
    osmFetched: input.osm.length,
    lacityFetched: input.lacity.length,
    matched: 0,
    kept: 0,
    keptWithHours: 0,
    dropped: {},
    loosened: [],
  };

  const run = (threshold: number) => {
    const multi = multiLocationNames(businesses, threshold);
    const eligible: Eligible[] = [];
    const dropped: { row: CandidateRow; reason: DropReason }[] = [];
    const sorted = [...input.osm].sort((a, b) =>
      `${a.type}${a.id}`.localeCompare(`${b.type}${b.id}`),
    );
    let matched = 0;
    for (const element of sorted) {
      const tags = element.tags ?? {};
      const lat = element.lat ?? element.center?.lat;
      const lng = element.lon ?? element.center?.lon;
      const row = emptyRow();
      row.osm_id = `${element.type}/${element.id}`;
      row.retrieved_on = input.retrievedOn;
      row.name = (tags.name ?? '').trim();
      row.lat = lat === undefined ? '' : lat.toFixed(6);
      row.lng = lng === undefined ? '' : lng.toFixed(6);
      row.id = `${slug(row.name) || 'unnamed'}-${element.type[0]}${element.id}`;
      const drop = (reason: DropReason) => dropped.push({ row, reason });

      if (lat === undefined || lng === undefined || !inCorridor({ lat, lng })) {
        drop('outside-corridor');
        continue;
      }
      if (!row.name) {
        drop('no-name');
        continue;
      }
      if (tags.brand || tags['brand:wikidata'] || tags['operator:wikidata']) {
        drop('chain-brand-tag');
        continue;
      }
      const key = normalizeName(row.name);
      if (denylist.has(key)) {
        drop('chain-denylist');
        continue;
      }
      if (multi.has(key)) {
        drop('chain-multi-location');
        continue;
      }
      const interests = interestsFor(tags);
      if (interests.length === 0) {
        drop('no-matching-interest');
        continue;
      }
      const match = findMatch(row.name, { lat, lng }, businesses);
      if (match) matched += 1;
      row.address = osmAddress(tags) || match?.address || '';
      if (!row.address) {
        drop('no-address');
        continue;
      }
      const rawHours = tags.opening_hours ?? '';
      const hours = rawHours ? parseOsmHours(rawHours) : null;
      row.category = interests[0]!;
      row.interests = interests.join('|');
      row.neighborhood = nearestNeighborhood({ lat, lng });
      row.hours = hours ? formatHours(hours) : '';
      row.raw_hours = rawHours;
      row.website = tags.website ?? tags['contact:website'] ?? '';
      row.phone = tags.phone ?? tags['contact:phone'] ?? '';
      row.lacity_account = match?.account ?? '';
      row.since = match?.startDate ?? '';
      row.languages = languagesFrom(tags).join('|');
      row.boost = String(
        communityBoost({ website: row.website, address: row.address, hours }),
      );
      const notes: string[] = [];
      if (match?.startDate)
        notes.push(
          `since ${match.startDate.slice(0, 4)} (LA City location start date)`,
        );
      if (rawHours && !hours)
        notes.push('opening_hours could not be parsed; review raw_hours');
      row.notes = notes.join('; ');
      eligible.push({ row, lat, hasHours: hours !== null });
    }
    return { eligible, dropped, matched };
  };

  let result = run(CHAIN_ADDRESS_COUNT);
  if (result.eligible.length < KEEP_MIN) {
    const loosened = run(CHAIN_ADDRESS_COUNT + 2);
    if (loosened.eligible.length > result.eligible.length) {
      summary.loosened.push(
        `multi-location chain rule raised from ${CHAIN_ADDRESS_COUNT} to ${CHAIN_ADDRESS_COUNT + 2} addresses because fewer than ${KEEP_MIN} shops passed`,
      );
      result = loosened;
    }
  }

  const picked = select(result.eligible);
  const kept: CandidateRow[] = [];
  const notSelected: CandidateRow[] = [];
  for (const { row, hasHours } of result.eligible) {
    if (picked.has(row.id)) {
      row.keep = 'y';
      kept.push(row);
      if (hasHours) summary.keptWithHours += 1;
    } else {
      row.keep = 'n';
      row.drop_reason = 'not-selected';
      notSelected.push(row);
    }
  }
  for (const { row, reason } of result.dropped) {
    row.keep = 'n';
    row.drop_reason = reason;
  }
  const droppedRows = [...notSelected, ...result.dropped.map(({ row }) => row)];
  for (const row of droppedRows) {
    const reason = row.drop_reason as DropReason;
    summary.dropped[reason] = (summary.dropped[reason] ?? 0) + 1;
  }
  summary.matched = result.matched;
  summary.kept = kept.length;
  return {
    rows: [...kept.sort((a, b) => a.id.localeCompare(b.id)), ...droppedRows],
    summary,
  };
}
