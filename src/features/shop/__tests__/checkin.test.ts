import AsyncStorage from '@react-native-async-storage/async-storage';
import { dailyInstallHash, losAngelesDay, recordCheckin } from '../checkin';

const config = {
  url: 'https://fixture.supabase.test',
  anonKey: 'fixture-anon-key',
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

function respond(body: unknown, status = 200) {
  return jest.fn(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  ) as unknown as jest.MockedFunction<typeof fetch>;
}

describe('losAngelesDay', () => {
  it('uses the Los Angeles date, not UTC', () => {
    expect(losAngelesDay(new Date('2028-07-23T05:00:00Z'))).toBe('2028-07-22');
    expect(losAngelesDay(new Date('2028-07-23T08:00:00Z'))).toBe('2028-07-23');
  });
});

describe('dailyInstallHash', () => {
  it('is the same all day and different the next day', async () => {
    const morning = await dailyInstallHash(
      new Date('2028-07-22T09:00:00-07:00'),
    );
    const night = await dailyInstallHash(new Date('2028-07-22T23:00:00-07:00'));
    const next = await dailyInstallHash(new Date('2028-07-23T09:00:00-07:00'));
    expect(morning).toMatch(/^[0-9a-f]{64}$/);
    expect(night).toBe(morning);
    expect(next).not.toBe(morning);
  });

  it('differs between installs', async () => {
    const at = new Date('2028-07-22T09:00:00-07:00');
    const first = await dailyInstallHash(at);
    await AsyncStorage.clear();
    expect(await dailyInstallHash(at)).not.toBe(first);
  });
});

describe('recordCheckin', () => {
  const at = new Date('2028-07-22T12:00:00-07:00');

  it('sends only the shop id and the daily hash', async () => {
    const fetchImpl = respond(true);
    expect(
      await recordCheckin('fixture-records-co', at, config, fetchImpl),
    ).toBe('recorded');
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe(
      'https://fixture.supabase.test/rest/v1/rpc/record_checkin',
    );
    expect(init?.method).toBe('POST');
    const body = JSON.parse(String(init?.body));
    expect(Object.keys(body).sort()).toEqual(['p_install_hash', 'p_shop_id']);
    expect(body.p_shop_id).toBe('fixture-records-co');
  });

  it('reports a repeat the same day', async () => {
    expect(
      await recordCheckin('fixture-records-co', at, config, respond(false)),
    ).toBe('already');
  });

  it('reports a failure without throwing', async () => {
    expect(
      await recordCheckin('fixture-records-co', at, config, respond({}, 500)),
    ).toBe('failed');
    const offline = jest.fn(() =>
      Promise.reject(new TypeError('Network request failed')),
    );
    expect(
      await recordCheckin(
        'fixture-records-co',
        at,
        config,
        offline as unknown as typeof fetch,
      ),
    ).toBe('failed');
  });
});
