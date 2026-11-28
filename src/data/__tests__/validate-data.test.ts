import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateData, validateRecords } from '../../../scripts/validate-data';

const dataDir = join(__dirname, '..');

describe('validateData', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'data-check-'));
    for (const file of [
      'interests.json',
      'venues.json',
      'events.json',
      'shops.json',
    ]) {
      cpSync(join(dataDir, file), join(dir, file));
    }
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('passes the shipped data', () => {
    expect(validateData(dataDir, process.cwd()).errors).toEqual([]);
  });

  it('fails on fixture shops, and on fixture data outside the corridor', () => {
    cpSync(join(dataDir, '__fixtures__/shops.json'), join(dir, 'shops.json'));
    const { errors } = validateData(dir, process.cwd());
    expect(
      errors.some((error) => error.includes('fixture shops must not ship')),
    ).toBe(true);
    expect(errors).toContain(
      'shop fixture-sunday-closed-books: coordinates are outside the corridor',
    );
  });

  it('fails when an event points at an unknown venue or an id repeats', () => {
    const events = JSON.parse(
      readFileSync(join(dataDir, 'events.json'), 'utf8'),
    ) as { venueId: string }[];
    writeFileSync(
      join(dir, 'events.json'),
      JSON.stringify([...events, { ...events[0], venueId: 'nowhere' }]),
    );
    const { errors } = validateData(dir, process.cwd());
    expect(
      errors.some((error) => error.includes('unknown venue "nowhere"')),
    ).toBe(true);
    expect(errors.some((error) => error.includes('duplicate id'))).toBe(true);
  });

  it('fails when a listed photo is missing on disk', () => {
    const [shop] = JSON.parse(
      readFileSync(join(dataDir, '__fixtures__/shops.json'), 'utf8'),
    ) as Record<string, unknown>[];
    const real = {
      ...shop,
      name: 'Test Shop',
      photo: {
        asset: 'assets/shops/missing.jpg',
        credit: 'Team',
        permission: 'owner-provided',
      },
    };
    writeFileSync(join(dir, 'shops.json'), JSON.stringify([real]));
    expect(validateData(dir, process.cwd()).errors).toContain(
      'shop fixture-records-co: photo assets/shops/missing.jpg is not on disk',
    );
  });

  it('warns about a short shop list', () => {
    const shops = JSON.parse(
      readFileSync(join(dataDir, 'shops.json'), 'utf8'),
    ) as unknown[];
    writeFileSync(join(dir, 'shops.json'), JSON.stringify(shops.slice(0, 1)));
    expect(
      validateData(dir, process.cwd()).warnings.some((warning) =>
        warning.includes('aim for 15'),
      ),
    ).toBe(true);
  });
});

describe('validateRecords', () => {
  const records = JSON.parse(
    readFileSync('supabase/tests/fixtures/shops.json', 'utf8'),
  ) as Record<string, unknown>[];
  const shops = JSON.parse(
    readFileSync(join(dataDir, '__fixtures__/shops.json'), 'utf8'),
  ) as Record<string, unknown>[];

  it('passes the seed records and the bundle they build', () => {
    expect(validateRecords(records, shops)).toEqual([]);
    expect(
      validateRecords(
        JSON.parse(readFileSync('supabase/seed/shops.json', 'utf8')),
        JSON.parse(readFileSync(join(dataDir, 'shops.json'), 'utf8')),
      ),
    ).toEqual([]);
  });

  it('fails when the bundle drifts from the records', () => {
    const drifted = shops.map((shop, index) =>
      index === 0 ? { ...shop, baseScore: 2 } : shop,
    );
    expect(validateRecords(records, drifted.slice(0, 5))).toEqual([
      'shop fixture-records-co: src/data/shops.json differs from its seed record; rerun npm run data:import',
      'shop fixture-coin-exchange: in supabase/seed/shops.json only',
    ]);
  });

  it('fails on a record without a boost', () => {
    const { communityBoost: _omit, ...record } = records[0]!;
    expect(validateRecords([record], [])[0]).toMatch(/communityBoost/);
  });
});
