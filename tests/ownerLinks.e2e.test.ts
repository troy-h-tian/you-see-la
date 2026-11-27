// An owner from start to finish, against the real migrations: the team issues a link, the owner
// page makes every kind of change, and the app's own repository and check-in code see the result.
// `npm run db:test` runs it on its throwaway Postgres (OWNER_E2E_PSQL is set there); a plain
// `npm test` skips it. A small stand-in for PostgREST turns each request into SQL run as anon.
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createOwnerApi, OwnerError } from '../owner-web/src/api';
import { weekFromForm, weekToForm } from '../owner-web/src/hours';
import { tokenFromHash } from '../owner-web/src/link';
import {
  hashUpdatesSql,
  issueLinks,
  merchantsToLink,
} from '../scripts/make-owner-links';
import { shopImage } from '@/data/photos';
import { fromShopRow } from '@/data/rows';
import { createRemoteRepository } from '@/data/supabase';
import type { Shop } from '@/domain/types';
import { recordCheckin } from '@/features/shop/checkin';

const psqlArgs = process.env.OWNER_E2E_PSQL?.split(' ').filter(Boolean);
const run = psqlArgs ? describe : describe.skip;
const config = { url: 'https://e2e.supabase.test', anonKey: 'e2e-anon-key' };

function sql(statement: string, role: 'anon' | 'postgres' = 'anon'): string {
  const prefix = role === 'anon' ? 'set role anon; ' : '';
  return execFileSync(
    psqlArgs![0]!,
    [
      ...psqlArgs!.slice(1),
      '-X',
      '-q',
      '-t',
      '-A',
      '-v',
      'ON_ERROR_STOP=1',
      '-v',
      'VERBOSITY=verbose',
      '-c',
      `${prefix}${statement}`,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
}

const literal = (value: unknown) => {
  if (value === null || value === undefined) return 'null';
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const tag = `q${randomUUID().replace(/-/g, '')}`;
  return `$${tag}$${text}$${tag}$`;
};

const JSONB_ARGS = new Set(['p_hours', 'p_periods']);

/** Just enough of PostgREST for the owner page and the app. */
const postgrest: typeof fetch = async (input, init) => {
  const url = new URL(String(input));
  const respond = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  try {
    const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(url.pathname);
    if (rpc) {
      const name = rpc[1]!;
      const args = JSON.parse(String(init?.body ?? '{}')) as Record<
        string,
        unknown
      >;
      const list = Object.entries(args)
        .map(
          ([key, value]) =>
            `${key} => ${literal(value)}${JSONB_ARGS.has(key) ? '::jsonb' : ''}`,
        )
        .join(', ');
      const out = sql(
        `select coalesce(to_jsonb(r), 'null') from (select public.${name}(${list})) s(r)`,
      );
      return respond(200, JSON.parse(out || 'null'));
    }
    const upload = /^\/storage\/v1\/object\/owner-photos\/(.+)$/.exec(
      url.pathname,
    );
    if (upload) {
      sql(
        `insert into storage.objects (bucket_id, name) values ('owner-photos', ${literal(upload[1])})`,
      );
      return respond(200, { Key: `owner-photos/${upload[1]}` });
    }
    if (url.pathname === '/rest/v1/public_shops') {
      return respond(
        200,
        JSON.parse(
          sql(
            `select coalesce(json_agg(p order by p.id), '[]') from public.public_shops p`,
          ),
        ),
      );
    }
    return respond(404, { message: 'not in this stand-in' });
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? error);
    const match = /ERROR:\s+(\w{5}):\s+(.*)/.exec(stderr);
    const code = match?.[1] ?? 'XX000';
    const status = code.startsWith('PT')
      ? Number(code.slice(2))
      : code === '42501'
        ? 403
        : 400;
    return respond(status, { code, message: match?.[2]?.trim() ?? stderr });
  }
};

const emptyShops = {
  getAll: () => Promise.resolve<Shop[]>([]),
  getById: () => Promise.resolve(null),
  getByIds: () => Promise.resolve<Shop[]>([]),
};
let cacheRun = 0;
async function shopInApp(id: string): Promise<Shop | null> {
  const repository = createRemoteRepository({
    config,
    path: 'public_shops?select=*&order=id',
    cacheKey: `e2e-${(cacheRun += 1)}`,
    fromRow: fromShopRow,
    fallback: emptyShops,
    fetchImpl: postgrest,
  });
  return repository.getById(id);
}

const shopId = 'fixture-e2e-panaderia';
const merchantId = '00000000-0000-4000-8000-0000000000e2';

run('an owner keeps their listing current through the private link', () => {
  let token = '';

  beforeAll(() => {
    sql(
      `insert into public.shops (id, name, neighborhood, address, lat, lng, category, interests, retrieved_on, published)
         values ('${shopId}', 'Fixture Panadería', 'Fixture Park', '9 Fixture Ave', 33.97, -118.34, 'food', '{food}', '2026-11-26', true)`,
      'postgres',
    );
    sql(
      `insert into public.merchants (id, shop_id, contact, language, consent_at)
         values ('${merchantId}', '${shopId}', 'owner@example.test', 'es', now())`,
      'postgres',
    );
    const [link] = issueLinks(
      merchantsToLink([
        {
          id: merchantId,
          shop_id: shopId,
          shop_name: 'Fixture Panadería',
          language: 'es',
          consent_at: new Date().toISOString(),
          revoked_at: null,
          link_token_hash: null,
        },
      ]),
      'https://owner.example.test/you-see-la/',
    );
    sql(hashUpdatesSql([link!]), 'postgres');
    token = tokenFromHash(new URL(link!.link).hash)!;
    process.env.EXPO_PUBLIC_SUPABASE_URL = config.url;
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = config.anonKey;
  });

  const api = () =>
    createOwnerApi(config, token, {
      fetchImpl: postgrest,
      sha256Hex: (text) =>
        Promise.resolve(createHash('sha256').update(text).digest('hex')),
      randomId: randomUUID,
    });

  it('opens the generated link on the owner’s shop, in their language, with what is missing', async () => {
    const page = await api().page();
    expect(page.language).toBe('es');
    expect(page.shop).toMatchObject({
      id: shopId,
      hours: null,
      ownersPick: null,
      hasPhoto: false,
    });
  });

  it('changes the hours and today, which the app sees at once', async () => {
    const form = weekToForm(null);
    for (const day of [0, 1, 2, 3, 4, 5, 6] as const) {
      form[day] = {
        closed: false,
        periods: [{ open: '07:00', close: '15:00', overnight: false }],
      };
    }
    form[6] = {
      closed: false,
      periods: [{ open: '18:00', close: '01:00', overnight: true }],
    };
    const hours = weekFromForm(form).hours!;
    await api().setHours(hours);
    expect((await shopInApp(shopId))?.hours).toEqual(hours);

    await api().setToday([]);
    const today = Number(
      sql(
        `select extract(dow from (now() at time zone 'America/Los_Angeles'))::int`,
      ),
    );
    const closedToday = await shopInApp(shopId);
    expect(closedToday?.hours?.[today as 0]).toEqual([]);

    await api().setToday(null);
    expect((await shopInApp(shopId))?.hours).toEqual(hours);
  });

  it('sends a pick and a photo to the team, not to the app', async () => {
    await api().suggestPick('Prueba la concha de vainilla');
    await api().addPhoto(new Blob(['jpeg'], { type: 'image/jpeg' }));
    const page = await api().page();
    expect(page.pending.map((change) => change.field)).toEqual([
      'owners_pick',
      'photo',
    ]);
    const shop = await shopInApp(shopId);
    expect(shop?.ownersPick).toBeNull();
    expect(shop?.photo).toBeNull();
  });

  it('shows both in the app once the team approves them', async () => {
    sql(
      `update public.pending_changes set value = value || '{"en": "Try the vanilla concha"}', status = 'approved'
         where shop_id = '${shopId}' and field = 'owners_pick'`,
      'postgres',
    );
    sql(
      `update public.pending_changes set status = 'approved' where shop_id = '${shopId}' and field = 'photo'`,
      'postgres',
    );
    const shop = await shopInApp(shopId);
    expect(shop?.ownersPick).toEqual({
      en: 'Try the vanilla concha',
      es: 'Prueba la concha de vainilla',
    });
    const image = shopImage(shop!.photo);
    expect(image?.source).toEqual({
      uri: expect.stringMatching(
        /^https:\/\/e2e\.supabase\.test\/storage\/v1\/object\/public\/owner-photos\/[0-9a-f]{64}\/[0-9a-f-]{36}\.jpg$/,
      ),
    });
    expect(image?.credit).toBe('Fixture Panadería');
  });

  it("counts a visitor's check-in on the owner's page", async () => {
    expect(await recordCheckin(shopId, new Date(), config, postgrest)).toBe(
      'recorded',
    );
    expect((await api().page()).week.checkins).toBe(1);
  });

  it('stops working once the team revokes the link', async () => {
    sql(
      `update public.merchants set revoked_at = now() where id = '${merchantId}'`,
      'postgres',
    );
    await expect(api().page()).rejects.toEqual(new OwnerError('invalid_link'));
    await expect(api().setToday([])).rejects.toEqual(
      new OwnerError('invalid_link'),
    );
  });
});
