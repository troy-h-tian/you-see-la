// The pilot against the real migrations: an unpublished shop leaves the app on its next load, and
// the app's own tracker lands its events in the metric views. `npm run db:test` runs it; a plain
// `npm test` skips it.
import { createTracker } from '@/analytics/client';
import { fromShopRow } from '@/data/rows';
import { createRemoteRepository } from '@/data/supabase';
import type { Shop } from '@/domain/types';
import { describeWithDatabase, postgrest, sql } from './e2e/postgrest';

const config = { url: 'https://e2e.supabase.test', anonKey: 'e2e-anon-key' };
const shopId = 'fixture-e2e-pilot-shop';
const emptyShops = {
  getAll: () => Promise.resolve<Shop[]>([]),
  getById: () => Promise.resolve(null),
  getByIds: () => Promise.resolve<Shop[]>([]),
};

/** One load of the app's shop repository, which is what one launch of the app does. */
let launches = 0;
function launchApp() {
  return createRemoteRepository({
    config,
    path: 'public_shops?select=*&order=id',
    cacheKey: `pilot-e2e-${(launches += 1)}`,
    fromRow: fromShopRow,
    fallback: emptyShops,
    fetchImpl: postgrest,
  });
}

describeWithDatabase('the pilot, end to end', () => {
  beforeAll(() => {
    sql(
      `insert into public.shops (id, name, neighborhood, address, lat, lng, category, interests, retrieved_on, published)
         values ('${shopId}', 'Fixture Pilot Records', 'Fixture Park', '10 Fixture Ave', 33.97, -118.34, 'records', '{records}', '2026-11-26', true)`,
      'postgres',
    );
  });

  it("counts the app's own events in the pilot views", async () => {
    const track = createTracker({
      config,
      enabled: true,
      installHash: async () => 'f'.repeat(64),
      fetchImpl: postgrest,
    });
    await track({ name: 'app_open' });
    await track({ name: 'stop_added', shopId });
    await track({
      name: 'error',
      error: new Error('Row 12 at 33.97, -118.34 failed'),
    });
    const today = sql(
      `select row_to_json(d) from pilot.daily d where day = (now() at time zone 'America/Los_Angeles')::date`,
      'postgres',
    );
    expect(JSON.parse(today)).toMatchObject({
      visitors_adding: 1,
      stops_added: 1,
      errors: 1,
    });
    expect(
      sql(
        `select detail from public.app_events where name = 'error'`,
        'postgres',
      ),
    ).toBe('Error: Row at ., -. failed');
  });

  it('takes an unpublished shop out of the app on its next load', async () => {
    const before = launchApp();
    expect(await before.getById(shopId)).not.toBeNull();

    sql(
      `update public.shops set published = false where id = '${shopId}'`,
      'postgres',
    );

    const after = launchApp();
    expect(await after.getById(shopId)).toBeNull();
    expect((await after.getAll()).map((shop) => shop.id)).not.toContain(shopId);
    // A phone that loaded before the change keeps its copy until the app starts again.
    expect(await before.getById(shopId)).not.toBeNull();
  });

  it('stops counting events for an unpublished shop', async () => {
    expect(
      sql(
        `select public.record_event('stop_added', repeat('f', 64), '${shopId}')`,
      ),
    ).toBe('f');
  });
});
