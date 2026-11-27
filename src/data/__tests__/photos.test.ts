import { shopImage } from '../photos';

const hash = 'a'.repeat(64);
const path = `owner-photos/${hash}/0b6c7a52-6a1f-4d38-9a51-4d0b1b6f2a10.jpg`;
const owner = {
  asset: `storage:${path}`,
  credit: 'Fixture Records Co.',
  permission: 'owner-provided' as const,
};
const saved = { ...process.env };

afterEach(() => {
  process.env = { ...saved };
});

describe('shopImage', () => {
  it('shows an approved owner photo from the project storage', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://fixture.supabase.test/';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'fixture-anon-key';
    expect(shopImage(owner)).toEqual({
      source: {
        uri: `https://fixture.supabase.test/storage/v1/object/public/${path}`,
      },
      credit: 'Fixture Records Co.',
    });
  });

  it('uses the placeholder without a backend, for odd paths, and for unlisted assets', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    expect(shopImage(owner)).toBeNull();
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://fixture.supabase.test';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'fixture-anon-key';
    expect(
      shopImage({ ...owner, asset: 'storage:owner-photos/../x.jpg' }),
    ).toBeNull();
    expect(shopImage({ ...owner, asset: 'fixture.jpg' })).toBeNull();
    expect(shopImage(null)).toBeNull();
  });
});
