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
