import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CANDIDATE_COLUMNS,
  buildCandidates,
  findMatch,
  inCorridor,
  multiLocationNames,
  readLacity,
  type CandidateRow,
  type OsmElement,
} from '../lib/candidates';
import { parseCsv, toCsv } from '../lib/csv';

const raw = join(__dirname, '../../../src/data/__fixtures__/raw');
const osm = (
  JSON.parse(readFileSync(join(raw, 'osm-sample.json'), 'utf8')) as {
    elements: OsmElement[];
  }
).elements;
const lacity = parseCsv(readFileSync(join(raw, 'lacity-sample.csv'), 'utf8'));
const chains = readFileSync(
  join(__dirname, '../../../data/chains.txt'),
  'utf8',
);

const build = (elements: readonly OsmElement[] = osm) =>
  buildCandidates({ osm: elements, lacity, chains, retrievedOn: '2026-11-26' });

function row(rows: CandidateRow[], osmId: string) {
  const found = rows.find((candidate) => candidate.osm_id === osmId);
  if (!found) throw new Error(`no row for ${osmId}`);
  return found;
}

describe('buildCandidates', () => {
  const { rows, summary } = build();

  it('drops rows with a brand tag and rows on the chain list', () => {
    expect(row(rows, 'node/103').drop_reason).toBe('chain-brand-tag');
    expect(row(rows, 'node/104').drop_reason).toBe('chain-denylist');
  });

  it('drops names that LA City lists at many addresses, even after loosening', () => {
    expect(row(rows, 'node/109').drop_reason).toBe('chain-multi-location');
  });

  it('drops points outside the corridor, unnamed rows, unmapped categories and rows with no address', () => {
    expect(row(rows, 'node/105').drop_reason).toBe('outside-corridor');
    expect(row(rows, 'node/106').drop_reason).toBe('no-name');
    expect(row(rows, 'node/110').drop_reason).toBe('no-matching-interest');
    expect(row(rows, 'node/111').drop_reason).toBe('no-address');
  });

  it('keeps independent shops and lists kept rows before dropped ones', () => {
    const kept = rows
      .filter((candidate) => candidate.keep === 'y')
      .map((candidate) => candidate.osm_id);
    expect(kept.sort()).toEqual([
      'node/101',
      'node/102',
      'node/107',
      'node/108',
      'way/112',
    ]);
    const firstDropped = rows.findIndex((candidate) => candidate.keep !== 'y');
    expect(
      rows.slice(firstDropped).every((candidate) => candidate.keep === 'n'),
    ).toBe(true);
    expect(summary.kept).toBe(5);
    expect(summary.keptWithHours).toBe(2);
  });

  it('links an OSM shop to its LA City record and keeps the start date as a note, not a tag', () => {
    const records = row(rows, 'node/101');
    expect(records.lacity_account).toBe('0000101-0001-0');
    expect(records.since).toBe('1987-03-01');
    expect(records.notes).toContain('since 1987');
    expect(records.tags).toBe('');
    expect(row(rows, 'node/107').lacity_account).toBe('0000107-0001-0');
    expect(summary.matched).toBe(2);
  });

  it('does not link a different shop with a similar name next door', () => {
    expect(row(rows, 'node/102').lacity_account).toBe('');
  });

  it('keeps the raw hours string when it cannot be parsed', () => {
    const bakery = row(rows, 'node/108');
    expect(bakery.hours).toBe('');
    expect(bakery.raw_hours).toBe('call ahead, usually mornings');
    expect(bakery.notes).toContain('could not be parsed');
  });

  it('takes languages only from language tags and leaves price and photo fields empty', () => {
    expect(row(rows, 'node/101').languages).toBe('es');
    expect(row(rows, 'way/112').languages).toBe('');
    expect(rows.every((candidate) => candidate.price_level === '')).toBe(true);
  });

  it('loosens the multi-location rule only when that lets more shops through, and says so', () => {
    expect(summary.loosened).toEqual([]);
    const threeAddresses = lacity.filter(
      (record) => !/^0000109-000[45]/.test(record.location_account ?? ''),
    );
    const loosened = buildCandidates({
      osm,
      lacity: threeAddresses,
      chains,
      retrievedOn: '2026-11-26',
    });
    expect(loosened.summary.loosened).toHaveLength(1);
    expect(row(loosened.rows, 'node/109').keep).toBe('y');
  });

  it('is deterministic, whatever order the raw elements come in', () => {
    const first = toCsv(CANDIDATE_COLUMNS, build().rows);
    const second = toCsv(CANDIDATE_COLUMNS, build([...osm].reverse()).rows);
    expect(second).toBe(first);
  });
});

describe('inCorridor', () => {
  it('accepts SoFi Stadium and rejects Hollywood', () => {
    expect(inCorridor({ lat: 33.9535, lng: -118.3392 })).toBe(true);
    expect(inCorridor({ lat: 34.1, lng: -118.33 })).toBe(false);
  });
});

describe('findMatch', () => {
  const businesses = readLacity(lacity);

  it('picks the record at the same place, not a namesake across town', () => {
    expect(
      findMatch(
        'Fixture Records Co.',
        { lat: 34.0049, lng: -118.3308 },
        businesses,
      )?.account,
    ).toBe('0000101-0001-0');
  });

  it('matches on the DBA name and returns null past 75 m', () => {
    expect(
      findMatch(
        'Fixture Taco Stand',
        { lat: 33.9861, lng: -118.3309 },
        businesses,
      )?.account,
    ).toBe('0000107-0001-0');
    expect(
      findMatch(
        'Fixture Taco Stand',
        { lat: 33.9875, lng: -118.3309 },
        businesses,
      ),
    ).toBeNull();
  });
});

describe('multiLocationNames', () => {
  it('counts distinct addresses per normalized name', () => {
    const businesses = readLacity(lacity);
    expect(multiLocationNames(businesses, 3).has('fixture multi mart')).toBe(
      true,
    );
    expect(multiLocationNames(businesses, 3).has('fixture records')).toBe(
      false,
    );
  });
});
