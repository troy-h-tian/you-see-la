import { OwnerError, createOwnerApi } from '../api';
import { fixturePage } from '../__fixtures__/page';

const config = {
  url: 'https://fixture.supabase.test/',
  anonKey: 'fixture-anon-key',
};
const token = 'A'.repeat(43);

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('owner api', () => {
  it('sends the token to the RPC with the anon key', async () => {
    const fetchImpl = jest.fn((_url: string, _init?: RequestInit) =>
      json(fixturePage),
    );
    const page = await createOwnerApi(config, token, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    }).page();
    expect(page.shop.name).toBe('Fixture Records Co.');
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('https://fixture.supabase.test/rest/v1/rpc/owner_page');
    expect(JSON.parse(String(init?.body))).toEqual({ p_token: token });
    expect(init?.headers).toMatchObject({ apikey: 'fixture-anon-key' });
  });

  it('names the errors the page shows', async () => {
    const api = (status: number, message: string) =>
      createOwnerApi(config, token, {
        fetchImpl: () => json({ code: 'PT', message }, status),
      });
    await expect(api(404, 'invalid_link').page()).rejects.toEqual(
      new OwnerError('invalid_link'),
    );
    await expect(api(429, 'too_many_changes').suggestPick('x')).rejects.toEqual(
      new OwnerError('too_many_changes'),
    );
    await expect(api(400, 'invalid_hours').setToday([])).rejects.toEqual(
      new OwnerError('invalid'),
    );
    const offline = createOwnerApi(config, token, {
      fetchImpl: () => Promise.reject(new TypeError()),
    });
    await expect(offline.page()).rejects.toEqual(new OwnerError('network'));
  });

  it("uploads a photo under the link's folder, then sends it for review", async () => {
    const fetchImpl = jest.fn((_url: string, _init?: RequestInit) => json({}));
    const api = createOwnerApi(config, token, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      sha256Hex: () => Promise.resolve('f'.repeat(64)),
      randomId: () => '0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10',
    });
    const jpeg = new Blob(['x'], { type: 'image/jpeg' });
    await api.addPhoto(jpeg);
    const path = `${'f'.repeat(64)}/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg`;
    expect(fetchImpl.mock.calls[0]![0]).toBe(
      `https://fixture.supabase.test/storage/v1/object/owner-photos/${path}`,
    );
    expect(fetchImpl.mock.calls[0]![1]?.body).toBe(jpeg);
    expect(JSON.parse(String(fetchImpl.mock.calls[1]![1]?.body))).toEqual({
      p_token: token,
      p_path: path,
    });
  });
});
