import { createTracker, trackRecommended } from '../client';
import {
  EVENT_NAMES,
  errorDetail,
  eventPayload,
  type AppEvent,
} from '../events';

const HASH = 'a'.repeat(64);
const COORDINATE = /-?\d{1,3}\.\d{2,}/;
// An email, a phone number, a link, or a key that names a place or a person.
const PERSONAL =
  /@|:\/\/|\d{3}|"p_(lat|lng|lon|location|position|device|email|phone|name_)/i;

const everyEvent: AppEvent[] = [
  { name: 'app_open' },
  { name: 'onboarding_complete' },
  { name: 'stop_recommended', shopId: 'fixture-records-co' },
  { name: 'stop_added', shopId: 'fixture-records-co' },
  { name: 'stop_removed', shopId: 'fixture-records-co' },
  { name: 'alert_shown', shopId: 'fixture-records-co' },
  { name: 'checkin', shopId: 'fixture-records-co' },
  {
    name: 'error',
    error: new TypeError(
      'Cannot read position 34.0522, -118.2437 for fixture@example.test, call 310-555-0199\n    at MapScreen.tsx:42',
    ),
  },
];

describe('event payloads', () => {
  it('cover every event the database accepts', () => {
    expect(everyEvent.map((event) => event.name).sort()).toEqual(
      [...EVENT_NAMES].sort(),
    );
  });

  it.each(everyEvent)(
    '$name sends only its name, the daily hash and a shop or error kind',
    (event) => {
      const payload = eventPayload(event, HASH);
      const allowed = ['p_name', 'p_install_hash', 'p_shop_id', 'p_detail'];
      expect(Object.keys(payload).every((key) => allowed.includes(key))).toBe(
        true,
      );
      const body = JSON.stringify(payload);
      expect(body).not.toMatch(COORDINATE);
      expect(JSON.stringify({ ...payload, p_install_hash: '' })).not.toMatch(
        PERSONAL,
      );
      expect(payload.p_install_hash).toBe(HASH);
    },
  );

  it('keeps an error to its kind and first line, with no digits', () => {
    expect(errorDetail(new TypeError('x is 4.5 m away\nstack line 12'))).toBe(
      'TypeError: x is . m away',
    );
    expect(errorDetail('plain text')).toBe('Error: plain text');
    expect(errorDetail({ weird: true })).toBe('Unknown:');
    expect(
      errorDetail(
        new Error('no row for fixture@example.test at https://x.test/a'),
      ),
    ).toBe('Error: no row for … at …');
    expect(errorDetail(new Error('a'.repeat(500)))).toHaveLength(120);
  });
});

describe('the tracker', () => {
  const config = { url: 'https://fixture.supabase.test', anonKey: 'anon-key' };
  const at = new Date('2026-08-01T20:00:00Z');

  it('posts each event to record_event with nothing else in the body', async () => {
    const fetchImpl = jest.fn(
      async () => new Response('true'),
    ) as unknown as typeof fetch;
    const track = createTracker({
      config,
      enabled: true,
      installHash: async () => HASH,
      now: () => at,
      fetchImpl,
    });
    await track({ name: 'stop_added', shopId: 'fixture-records-co' });
    const [url, init] = (fetchImpl as unknown as jest.Mock).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(url).toBe('https://fixture.supabase.test/rest/v1/rpc/record_event');
    expect(JSON.parse(String(init.body))).toEqual({
      p_name: 'stop_added',
      p_install_hash: HASH,
      p_shop_id: 'fixture-records-co',
    });
  });

  it('sends nothing when turned off or without a backend', async () => {
    const fetchImpl = jest.fn() as unknown as typeof fetch;
    await createTracker({ config, enabled: false, fetchImpl })({
      name: 'app_open',
    });
    await createTracker({ config: null, enabled: true, fetchImpl })({
      name: 'app_open',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('never throws when the network fails', async () => {
    const fetchImpl = jest.fn(async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const track = createTracker({
      config,
      enabled: true,
      installHash: async () => HASH,
      fetchImpl,
    });
    await expect(track({ name: 'app_open' })).resolves.toBeUndefined();
  });

  it('counts a recommended shop once per launch', () => {
    const send = jest.fn(async () => undefined);
    trackRecommended(['fixture-a', 'fixture-b'], send);
    trackRecommended(['fixture-b', 'fixture-c'], send);
    expect(send.mock.calls.map((call: unknown[]) => call[0])).toEqual([
      { name: 'stop_recommended', shopId: 'fixture-a' },
      { name: 'stop_recommended', shopId: 'fixture-b' },
      { name: 'stop_recommended', shopId: 'fixture-c' },
    ]);
  });

  it('is off in development and demo builds, so rehearsals are not counted', () => {
    const fetchImpl = jest.spyOn(globalThis, 'fetch');
    jest.isolateModules(() => {
      process.env.EXPO_PUBLIC_SUPABASE_URL = config.url;
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = config.anonKey;
      const { track } =
        jest.requireActual<typeof import('../client')>('../client');
      void track({ name: 'app_open' });
    });
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    expect(fetchImpl).not.toHaveBeenCalled();
    fetchImpl.mockRestore();
  });
});
