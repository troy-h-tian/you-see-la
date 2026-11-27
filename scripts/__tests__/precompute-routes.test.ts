import {
  MAX_PAIR_METERS,
  MIN_GAP_MS,
  ROUTES_SOURCE,
  fetchRoute,
  precomputeRoutes,
  routePairs,
  routeUrl,
} from '../precompute-routes';
import { USER_AGENT } from '../data/config';

const a = { lat: 33.96221, lng: -118.35271 };
const b = { lat: 33.96641, lng: -118.35161 };
const far = { lat: 34.05, lng: -118.25 };

function osrm(duration = 300, distance = 400) {
  return new Response(
    JSON.stringify({
      code: 'Ok',
      routes: [
        {
          duration,
          distance,
          geometry: {
            coordinates: [
              [-118.352712, 33.962214],
              [-118.351611, 33.966409],
            ],
          },
        },
      ],
    }),
  );
}

const empty = { source: null, generatedOn: null, routes: [] };

describe('routePairs', () => {
  it('pairs each two points once, drops duplicates and pairs too far apart', () => {
    const pairs = routePairs([a, b, { ...a }, far]);
    expect(pairs).toEqual([
      [
        [33.96221, -118.35271],
        [33.96641, -118.35161],
      ],
    ]);
    expect(MAX_PAIR_METERS).toBeGreaterThan(1000);
  });
});

describe('fetchRoute', () => {
  it('asks the foot router with a User-Agent and keeps the path between our own points', async () => {
    const fetchImpl = jest.fn(() => Promise.resolve(osrm(301.6, 412.4)));
    const route = await fetchRoute(
      [33.96221, -118.35271],
      [33.96641, -118.35161],
      fetchImpl,
    );
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(routeUrl([33.96221, -118.35271], [33.96641, -118.35161]));
    expect(url).toContain('routed-foot');
    expect(url).toContain('-118.35271,33.96221;-118.35161,33.96641');
    expect(init.headers).toEqual({ 'User-Agent': USER_AGENT });
    expect(route).toEqual({
      from: [33.96221, -118.35271],
      to: [33.96641, -118.35161],
      seconds: 302,
      meters: 412,
      path: [
        [33.96221, -118.35271],
        [33.96221, -118.35271],
        [33.96641, -118.35161],
        [33.96641, -118.35161],
      ],
    });
  });

  it('returns null when there is no route and throws on an error status', async () => {
    const none = jest.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ code: 'NoRoute' }))),
    );
    await expect(fetchRoute([0, 0], [0.001, 0], none)).resolves.toBeNull();
    const down = jest.fn(() =>
      Promise.resolve(new Response('', { status: 429 })),
    );
    await expect(fetchRoute([0, 0], [0.001, 0], down)).rejects.toThrow('429');
  });
});

describe('precomputeRoutes', () => {
  it('waits between requests and stamps the source and date', async () => {
    const fetchImpl = jest.fn(() => Promise.resolve(osrm()));
    const sleep = jest.fn(() => Promise.resolve());
    const c = { lat: 33.9701, lng: -118.3501 };
    const file = await precomputeRoutes({
      locations: [a, b, c],
      existing: empty,
      today: '2026-11-27',
      fetchImpl,
      sleep,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(MIN_GAP_MS);
    expect(MIN_GAP_MS).toBeGreaterThanOrEqual(1000);
    expect(file.source).toBe(ROUTES_SOURCE);
    expect(file.generatedOn).toBe('2026-11-27');
    expect(file.routes).toHaveLength(3);
  });

  it('keeps routes it already has, in either direction, and drops ones no longer needed', async () => {
    const fetchImpl = jest.fn(() => Promise.resolve(osrm()));
    const kept = {
      from: [33.96641, -118.35161] as [number, number],
      to: [33.96221, -118.35271] as [number, number],
      seconds: 1,
      meters: 1,
      path: [
        [33.96641, -118.35161],
        [33.96221, -118.35271],
      ] as [number, number][],
    };
    const stale = { ...kept, to: [34.1, -118.3] as [number, number] };
    const file = await precomputeRoutes({
      locations: [a, b],
      existing: {
        source: ROUTES_SOURCE,
        generatedOn: '2026-11-01',
        routes: [kept, stale],
      },
      today: '2026-11-27',
      fetchImpl,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(file).toEqual({
      source: ROUTES_SOURCE,
      generatedOn: '2026-11-01',
      routes: [kept],
    });
  });
});
