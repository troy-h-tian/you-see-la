import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateData } from '../../../scripts/validate-data';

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
    expect(
      validateData(dataDir, process.cwd()).warnings.some((warning) =>
        warning.includes('aim for 15'),
      ),
    ).toBe(true);
  });
});
