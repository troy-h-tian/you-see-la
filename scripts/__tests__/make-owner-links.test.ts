import { tokenFromHash } from '../../owner-web/src/link';
import {
  cardsHtml,
  hashToken,
  hashUpdatesSql,
  issueLinks,
  merchantsToLink,
  newToken,
  type Merchant,
} from '../make-owner-links';

const merchant = (over: Partial<Merchant>): Merchant => ({
  id: '00000000-0000-4000-8000-000000000001',
  shop_id: 'fixture-records',
  shop_name: 'Fixture Records Co.',
  language: 'en',
  consent_at: '2026-11-20T10:00:00Z',
  revoked_at: null,
  link_token_hash: null,
  ...over,
});

describe('make-owner-links', () => {
  it('makes long random tokens and stores only their hash', () => {
    const token = newToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newToken()).not.toBe(token);
    expect(hashToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('links consented owners without a link, or the one being reissued', () => {
    const list = [
      merchant({}),
      merchant({
        id: '00000000-0000-4000-8000-000000000002',
        consent_at: null,
      }),
      merchant({
        id: '00000000-0000-4000-8000-000000000003',
        link_token_hash: 'f'.repeat(64),
      }),
      merchant({
        id: '00000000-0000-4000-8000-000000000004',
        revoked_at: '2026-11-21T00:00:00Z',
      }),
    ];
    expect(merchantsToLink(list).map((m) => m.id)).toEqual([
      '00000000-0000-4000-8000-000000000001',
    ]);
    expect(
      merchantsToLink(list, '00000000-0000-4000-8000-000000000004'),
    ).toHaveLength(1);
    expect(() =>
      merchantsToLink(list, '00000000-0000-4000-8000-000000000002'),
    ).toThrow('consent');
  });

  it('puts the token only in the link, and the hash in the database update', () => {
    const [issued] = issueLinks(
      [merchant({})],
      'https://example.test/you-see-la/',
      () => 'T'.repeat(43),
    );
    expect(issued!.link).toBe(
      `https://example.test/you-see-la/#t=${'T'.repeat(43)}`,
    );
    expect(tokenFromHash(new URL(issued!.link).hash)).toBe('T'.repeat(43));
    const sql = hashUpdatesSql([issued!]);
    expect(sql).toContain(hashToken('T'.repeat(43)));
    expect(sql).not.toContain('T'.repeat(43));
    expect(sql).toContain('revoked_at = null');
    expect(() => issueLinks([merchant({})], 'http://example.test/')).toThrow(
      'https',
    );
  });

  it("prints each card in the owner's language with a QR code", async () => {
    const links = issueLinks(
      [
        merchant({}),
        merchant({
          id: '00000000-0000-4000-8000-000000000005',
          language: 'es',
          shop_name: 'Café <Fixture>',
        }),
      ],
      'https://example.test/',
    );
    const html = await cardsHtml(links);
    expect(html.match(/<svg/g)).toHaveLength(2);
    expect(html).toContain('Update Fixture Records Co. on You See LA');
    expect(html).toContain('Actualiza Café &#60;Fixture&#62; en You See LA');
    expect(html).toContain('lang="es"');
  });
});
