// npm run owner-links: a private link and a printable QR card for each owner whose consent is
// recorded. docs/MERCHANTS.md has the team's steps.
//
// Only the sha256 of each token is stored. The tokens exist only in the printed cards, which go
// to owner-links/ (ignored by git). Shred spare copies.
//
//   OWNER_WEB_URL=https://<user>.github.io/you-see-la/ \
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run owner-links
//     links every consented merchant that has no link yet.
//   ... npm run owner-links -- --reissue <merchant id>
//     replaces that merchant's link (the old card stops working at once).
//   ... npm run owner-links -- --merchants file.json --sql out.sql
//     offline: reads merchants from a file and writes the hash updates as SQL.
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import QRCode from 'qrcode';
import { z } from 'zod';
import { isLocale, translate, type Locale } from '../owner-web/src/i18n';
import { ownerLink } from '../owner-web/src/link';

export const merchantSchema = z.object({
  id: z.string().uuid(),
  shop_id: z.string(),
  shop_name: z.string(),
  language: z.string(),
  consent_at: z.string().nullable(),
  revoked_at: z.string().nullable(),
  link_token_hash: z.string().nullable(),
});
export type Merchant = z.infer<typeof merchantSchema>;

export interface IssuedLink {
  merchant: Merchant;
  token: string;
  hash: string;
  link: string;
}

export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token: string) =>
  createHash('sha256').update(token, 'utf8').digest('hex');

/** Who gets a new link: consented, not revoked, and either unlinked or the one being reissued. */
export function merchantsToLink(
  merchants: readonly Merchant[],
  reissue?: string,
): Merchant[] {
  if (reissue) {
    const merchant = merchants.find((m) => m.id === reissue);
    if (!merchant) throw new Error(`no merchant ${reissue}`);
    if (!merchant.consent_at)
      throw new Error(`merchant ${reissue} has no recorded consent`);
    return [merchant];
  }
  return merchants.filter(
    (m) => m.consent_at && !m.revoked_at && !m.link_token_hash,
  );
}

export function issueLinks(
  merchants: readonly Merchant[],
  baseUrl: string,
  makeToken: () => string = newToken,
): IssuedLink[] {
  if (!/^https:\/\//.test(baseUrl))
    throw new Error('OWNER_WEB_URL must be an https address');
  return merchants.map((merchant) => {
    const token = makeToken();
    return {
      merchant,
      token,
      hash: hashToken(token),
      link: ownerLink(baseUrl, token),
    };
  });
}

/** Clears revoked_at too, so a reissued link works. */
export function hashUpdatesSql(links: readonly IssuedLink[]): string {
  return links
    .map(
      ({ merchant, hash }) =>
        `update public.merchants set link_token_hash = '${hash}', revoked_at = null where id = '${merchant.id}';`,
    )
    .join('\n')
    .concat('\n');
}

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function cardsHtml(links: readonly IssuedLink[]): Promise<string> {
  const cards = await Promise.all(
    links.map(async ({ merchant, link }) => {
      const locale: Locale = isLocale(merchant.language)
        ? merchant.language
        : 'en';
      const qr = await QRCode.toString(link, {
        type: 'svg',
        errorCorrectionLevel: 'M',
        margin: 1,
      });
      return `<section class="card" lang="${locale}">
  <h2>${escape(translate(locale, 'cardTitle', { shop: merchant.shop_name }))}</h2>
  <div class="qr">${qr}</div>
  <p>${escape(translate(locale, 'cardSteps'))}</p>
  <p class="small">${escape(translate(locale, 'cardPrivate'))}</p>
</section>`;
    }),
  );
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>You See LA owner cards</title>
<style>
  body { font-family: 'IBM Plex Sans', system-ui, sans-serif; color: #1E1A16; margin: 0; }
  .card { width: 3.5in; min-height: 5in; padding: 0.25in; border: 1px dashed #857A6C;
    display: inline-block; vertical-align: top; margin: 0.1in; page-break-inside: avoid; }
  h2 { font-family: Archivo, system-ui, sans-serif; font-size: 16pt; margin: 0 0 0.1in; }
  .qr svg { width: 2.4in; height: 2.4in; }
  p { font-size: 11pt; line-height: 1.35; margin: 0.08in 0; }
  .small { font-size: 9pt; }
</style>
</head>
<body>
${cards.join('\n')}
</body>
</html>
`;
}

const merchantRowSchema = z.object({
  id: z.string(),
  shop_id: z.string(),
  language: z.string(),
  consent_at: z.string().nullable(),
  revoked_at: z.string().nullable(),
  link_token_hash: z.string().nullable(),
  shops: z.object({ name: z.string() }),
});

async function hostedMerchants(
  url: string,
  key: string,
  fetchImpl: typeof fetch,
): Promise<Merchant[]> {
  const response = await fetchImpl(
    `${url}/rest/v1/merchants?select=id,shop_id,language,consent_at,revoked_at,link_token_hash,shops(name)&order=created_at`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  );
  if (!response.ok)
    throw new Error(`reading merchants failed: ${response.status}`);
  return z
    .array(merchantRowSchema)
    .parse(await response.json())
    .map(({ shops, ...row }) =>
      merchantSchema.parse({ ...row, shop_name: shops.name }),
    );
}

async function saveHashes(
  url: string,
  key: string,
  links: readonly IssuedLink[],
  fetchImpl: typeof fetch,
) {
  for (const { merchant, hash } of links) {
    const response = await fetchImpl(
      `${url}/rest/v1/merchants?id=eq.${merchant.id}`,
      {
        method: 'PATCH',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ link_token_hash: hash, revoked_at: null }),
      },
    );
    if (!response.ok)
      throw new Error(
        `saving the link for ${merchant.id} failed: ${response.status}`,
      );
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      reissue: { type: 'string' },
      merchants: { type: 'string' },
      sql: { type: 'string' },
      out: {
        type: 'string',
        default: `owner-links/cards-${new Date().toISOString().slice(0, 10)}.html`,
      },
    },
  });
  const baseUrl = process.env.OWNER_WEB_URL ?? '';
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const offline = Boolean(values.merchants);
  if (offline && !values.sql)
    throw new Error('--merchants needs --sql <file> for the hash updates');
  if (!offline && (!url || !key))
    throw new Error(
      'set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or use --merchants and --sql',
    );

  const all = offline
    ? z
        .array(merchantSchema)
        .parse(JSON.parse(readFileSync(values.merchants!, 'utf8')))
    : await hostedMerchants(url!, key!, fetch);
  const links = issueLinks(merchantsToLink(all, values.reissue), baseUrl);
  if (links.length === 0) {
    console.log('make-owner-links: every consented owner already has a link');
    return;
  }
  // Cards first: if saving fails halfway, rerunning issues fresh links for the rest.
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, await cardsHtml(links));
  if (offline) writeFileSync(values.sql!, hashUpdatesSql(links));
  else await saveHashes(url!, key!, links, fetch);
  console.log(
    `make-owner-links: ${links.length} card(s) in ${values.out}. Print them, then delete the file.`,
  );
}

if (process.argv[1]?.endsWith('make-owner-links.ts')) {
  main().catch((error: unknown) => {
    console.error(`make-owner-links failed: ${(error as Error).message}`);
    process.exit(1);
  });
}
