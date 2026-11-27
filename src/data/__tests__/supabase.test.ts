import AsyncStorage from '@react-native-async-storage/async-storage';
import fixtureShops from '../__fixtures__/shops.json';
import { createJsonRepository } from '../repository';
import { fromEventRow, fromShopRow, fromVenueRow } from '../rows';
import { shopSchema } from '../schema';
import {
  createRemoteRepository,
  REQUEST_TIMEOUT_MS,
  supabaseConfig,
} from '../supabase';
import type { Shop } from '../../domain/types';

const config = {
  url: 'https://fixture.supabase.test',
  anonKey: 'fixture-anon-key',
};
const bundled = createJsonRepository('shop', shopSchema, fixtureShops);
const shops = fixtureShops as Shop[];

function toRow(shop: Shop) {
  return {
    id: shop.id,
    name: shop.name,
    neighborhood: shop.neighborhood,
    address: shop.address,
    lat: shop.location.lat,
    lng: shop.location.lng,
    category: shop.category,
    interests: shop.interests,
    tags: shop.tags,
    price_level: shop.priceLevel,
    hours: shop.hours,
    owners_pick: shop.ownersPick,
    languages_spoken: shop.languagesSpoken,
    website: shop.website,
    photo: shop.photo,
    base_score: shop.baseScore,
    osm_id: shop.source.osmId ?? null,
    lacity_account: shop.source.lacityAccount ?? null,
    retrieved_on: shop.source.retrievedOn,
    reviewed: shop.reviewed,
  };
}

function respond(body: unknown, status = 200) {
  return jest.fn(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  ) as unknown as jest.MockedFunction<typeof fetch>;
}

function remote(fetchImpl: typeof fetch) {
  return createRemoteRepository({
    config,
    path: 'public_shops?select=*&order=id',
    cacheKey: 'shops',
    fromRow: fromShopRow,
    fallback: bundled,
    fetchImpl,
  });
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('createRemoteRepository', () => {
  it('reads the rows with the anon key and maps them to the same shops as the JSON', async () => {
    const fetchImpl = respond(shops.map(toRow));
    const repository = remote(fetchImpl);
    expect(await repository.getAll()).toEqual(shops);
    expect(await repository.getById('fixture-coin-exchange')).toEqual(
      shops.find((shop) => shop.id === 'fixture-coin-exchange'),
    );
    expect(
      (await repository.getByIds(['fixture-vintage-threads', 'nope'])).map(
        (shop) => shop.id,
      ),
    ).toEqual(['fixture-vintage-threads']);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(
      'https://fixture.supabase.test/rest/v1/public_shops?select=*&order=id',
    );
    expect(init?.headers).toMatchObject({
      apikey: 'fixture-anon-key',
      Authorization: 'Bearer fixture-anon-key',
    });
  });

  it('falls back to the last good response when offline', async () => {
    await remote(respond([toRow(shops[0]!)])).getAll();
    const offline = jest.fn(() =>
      Promise.reject(new TypeError('Network request failed')),
    );
    const ids = (await remote(offline as unknown as typeof fetch).getAll()).map(
      (shop) => shop.id,
    );
    expect(ids).toEqual([shops[0]!.id]);
  });

  it('uses the bundled JSON when offline before anything is cached', async () => {
    const offline = jest.fn(() =>
      Promise.reject(new TypeError('Network request failed')),
    );
    expect(await remote(offline as unknown as typeof fetch).getAll()).toEqual(
      shops,
    );
  });

  it('rejects a whole response with a bad row, and keeps the old cache', async () => {
    await remote(respond([toRow(shops[0]!)])).getAll();
    const bad = respond([
      toRow(shops[1]!),
      { ...toRow(shops[2]!), tags: ['sponsored'] },
    ]);
    expect((await remote(bad).getAll()).map((shop) => shop.id)).toEqual([
      shops[0]!.id,
    ]);
    expect(await AsyncStorage.getItem('you-see-la:cache:shops')).toContain(
      shops[0]!.id,
    );
  });

  it('treats a server error like being offline', async () => {
    expect(await remote(respond({ message: 'paused' }, 503)).getAll()).toEqual(
      shops,
    );
  });

  it('gives up after the timeout', async () => {
    jest.useFakeTimers();
    try {
      const hanging = jest.fn(
        (_url: unknown, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () =>
              reject(new Error('aborted')),
            );
          }),
      );
      const all = remote(hanging as unknown as typeof fetch).getAll();
      await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
      expect(await all).toEqual(shops);
    } finally {
      jest.useRealTimers();
    }
  });

  it('never asks for the boost', async () => {
    const fetchImpl = respond([]);
    await remote(fetchImpl).getAll();
    expect(JSON.stringify(fetchImpl.mock.calls)).not.toMatch(/boost/i);
  });
});

describe('row mappers', () => {
  it('maps an event row', () => {
    expect(
      fromEventRow({
        id: 'fixture-demo-afternoon',
        name: { en: 'Fixture demo event, afternoon' },
        venue_id: 'sofi-stadium',
        starts_at: '2028-07-23T01:00:00+00:00',
        is_demo: true,
      }),
    ).toEqual({
      id: 'fixture-demo-afternoon',
      name: { en: 'Fixture demo event, afternoon' },
      venueId: 'sofi-stadium',
      startsAt: '2028-07-23T01:00:00+00:00',
      isDemo: true,
    });
  });

  it('maps a venue row', () => {
    expect(
      fromVenueRow({
        id: 'sofi-stadium',
        name: 'SoFi Stadium',
        lat: 33.9535,
        lng: -118.3392,
      }),
    ).toEqual({
      id: 'sofi-stadium',
      name: 'SoFi Stadium',
      location: { lat: 33.9535, lng: -118.3392 },
    });
  });

  it('refuses a row without a base score', () => {
    const { base_score: _omit, ...row } = toRow(shops[0]!);
    expect(() => fromShopRow(row)).toThrow();
  });
});

describe('supabaseConfig', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('is null unless both the URL and the anon key are set', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'key';
    expect(supabaseConfig()).toBeNull();
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://fixture.supabase.test/';
    expect(supabaseConfig()).toEqual({
      url: 'https://fixture.supabase.test',
      anonKey: 'key',
    });
  });
});
