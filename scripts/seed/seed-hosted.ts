// npm run db:seed (second half): loads the same seed into the hosted Supabase project, through
// PostgREST with the service role key. Without SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the
// environment it skips and says what's missing. Never put the service key in an EXPO_PUBLIC_ variable.
import { hostedRequests, loadSeedData } from './lib';

async function main() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.log(
      'seed-hosted: skipped. To seed the hosted project, set SUPABASE_URL (Project Settings > API > Project URL) and SUPABASE_SERVICE_ROLE_KEY (the service_role secret) in your shell, and run the migrations first with `supabase db push`.',
    );
    return;
  }
  const requests = hostedRequests(loadSeedData('supabase/seed/shops.json'));
  const results = new Map<string, number>();
  for (const request of requests) {
    const response = await fetch(`${url}/rest/v1/${request.path}`, {
      method: request.method,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(request.prefer ? { Prefer: request.prefer } : {}),
      },
      body: JSON.stringify(request.body),
    });
    if (!response.ok)
      throw new Error(
        `${request.method} ${request.path}: HTTP ${response.status} ${await response.text()}`,
      );
    if (request.path === 'rpc/import_shop') {
      const outcome = String(await response.json());
      results.set(outcome, (results.get(outcome) ?? 0) + 1);
    }
  }
  const shops = [...results]
    .map(([outcome, count]) => `${count} ${outcome}`)
    .join(', ');
  console.log(
    `seed-hosted: venues, events and weights upserted; shops: ${shops || 'none'}`,
  );
}

main().catch((error: unknown) => {
  console.error(`seed-hosted failed: ${(error as Error).message}`);
  process.exit(1);
});
