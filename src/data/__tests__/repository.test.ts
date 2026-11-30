import fixtureEvents from '../__fixtures__/events.json';
import fixtureShops from '../__fixtures__/shops.json';
import {
  createJsonRepository,
  eventRepository,
  interestRepository,
  venueRepository,
} from '../repository';
import { eventSchema, shopSchema } from '../schema';

describe('JSON repositories', () => {
  const shops = createJsonRepository('shop', shopSchema, fixtureShops);

  it('returns all records, one by id, and several in the order asked', async () => {
    expect(await shops.getAll()).toHaveLength(6);
    expect((await shops.getById('fixture-records-co'))?.name).toBe(
      'Fixture Records Co.',
    );
    expect(await shops.getById('nope')).toBeNull();
    const picked = await shops.getByIds([
      'fixture-coin-exchange',
      'nope',
      'fixture-sunday-closed-books',
      'fixture-records-co',
    ]);
    expect(picked.map((shop) => shop.id)).toEqual([
      'fixture-coin-exchange',
      'fixture-sunday-closed-books',
      'fixture-records-co',
    ]);
  });

  it('covers the hours cases the domain logic needs', async () => {
    const all = await shops.getAll();
    expect(all.some((shop) => shop.hours === null)).toBe(true);
    expect(
      all.some(
        (shop) =>
          shop.hours &&
          Object.values(shop.hours)
            .flat()
            .some((p) => p.close > 1440),
      ),
    ).toBe(true);
    expect(all.some((shop) => shop.hours?.[0].length === 0)).toBe(true);
  });

  it('marks fixture events as demo events', async () => {
    const events = await createJsonRepository(
      'event',
      eventSchema,
      fixtureEvents,
    ).getAll();
    expect(events).toHaveLength(2);
    expect(events.every((event) => event.isDemo)).toBe(true);
  });

  it('throws a readable error for invalid bundled data', async () => {
    const broken = createJsonRepository('shop', shopSchema, [{ id: 'x' }]);
    await expect(broken.getAll()).rejects.toThrow(
      /Bundled shop data is invalid/,
    );
  });

  it('loads the shipped interests, venues and events', async () => {
    expect((await interestRepository.getAll()).length).toBeGreaterThanOrEqual(
      12,
    );
    expect(await venueRepository.getById('sofi-stadium')).not.toBeNull();
    const [event] = await eventRepository.getAll();
    expect(event?.venueId).toBe('sofi-stadium');
  });
});

it('uses bundled shop, event and venue data in demo mode even with a backend configured', async () => {
  const saved = process.env;
  const fetchSpy = jest
    .spyOn(globalThis, 'fetch')
    .mockRejectedValue(new Error('Offline'));
  process.env = {
    ...saved,
    EXPO_PUBLIC_DEMO: '1',
    EXPO_PUBLIC_SUPABASE_URL: 'https://fixture.supabase.test',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'fixture-test-key',
  };
  try {
    await jest.isolateModulesAsync(async () => {
      const repositories =
        jest.requireActual<typeof import('../repository')>('../repository');
      const [shops, events, venues] = await Promise.all([
        repositories.shopRepository.getAll(),
        repositories.eventRepository.getAll(),
        repositories.venueRepository.getAll(),
      ]);
      expect(shops.some((shop) => shop.name === 'Black Lantern Books')).toBe(
        true,
      );
      expect(events.some((event) => event.isDemo)).toBe(true);
      expect(venues.some((venue) => venue.id === 'sofi-stadium')).toBe(true);
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  } finally {
    process.env = saved;
    fetchSpy.mockRestore();
  }
});
