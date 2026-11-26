import { importShops } from '../lib/importer';

const knownInterests = new Set(['records', 'vintage']);

const base = {
  id: 'fixture-records-co-n1',
  name: 'Fixture Records Co.',
  category: 'records',
  interests: 'records|vintage',
  neighborhood: 'Leimert Park',
  lat: '34.004900',
  lng: '-118.330800',
  address: '1 Fixture Place',
  hours: 'Mon-Fri 11:00-19:00; Sat 10:00-22:00; Sun closed',
  osm_id: 'node/1',
  retrieved_on: '2026-11-26',
  boost: '0.6',
  keep: 'y',
};

describe('importShops', () => {
  it('imports kept rows only and marks them reviewed by the pipeline', () => {
    const shops = importShops([base, { ...base, id: 'skipped', keep: 'n' }], {
      knownInterests,
      reviewedOn: '2026-11-27',
    });
    expect(shops).toHaveLength(1);
    expect(shops[0]).toMatchObject({
      id: 'fixture-records-co-n1',
      priceLevel: null,
      ownersPick: null,
      photo: null,
      website: null,
      reviewed: { by: 'auto-pipeline', on: '2026-11-27' },
      source: { osmId: 'node/1', retrievedOn: '2026-11-26' },
    });
  });

  it('keeps a web address from the source record and rejects anything else', () => {
    const [shop] = importShops(
      [{ ...base, website: 'https://example.com/fixture-records' }],
      { knownInterests, reviewedOn: '2026-11-27' },
    );
    expect(shop?.website).toBe('https://example.com/fixture-records');
    expect(() =>
      importShops([{ ...base, website: 'javascript:alert(1)' }], {
        knownInterests,
        reviewedOn: '2026-11-27',
      }),
    ).toThrow(/fixture-records-co-n1.*website/);
  });

  it('rejects a row with bad hours, naming the row and the field', () => {
    expect(() =>
      importShops([base, { ...base, id: 'bad-hours', hours: 'Mon 9-5' }], {
        knownInterests,
        reviewedOn: '2026-11-27',
      }),
    ).toThrow(
      /Import stopped; nothing was written\.\nrow 3 \(bad-hours\), hours: /,
    );
  });

  it('lists every problem at once', () => {
    try {
      importShops(
        [
          { ...base, interests: 'records|polka' },
          { ...base, id: 'no-lat', lat: 'north' },
        ],
        {
          knownInterests,
          reviewedOn: '2026-11-27',
        },
      );
      throw new Error('expected importShops to throw');
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain(
        'row 2 (fixture-records-co-n1), interests: unknown interest polka',
      );
      expect(message).toContain('row 3 (no-lat), location.lat');
    }
  });
});
