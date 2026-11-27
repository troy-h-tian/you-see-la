// npm run db:seed (first half): writes supabase/seed.sql, which `supabase db reset` loads into the
// local database. Options: --shops <records.json> (default supabase/seed/shops.json), --out <file>.
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { buildSeedSql, loadSeedData } from './lib';

const { values } = parseArgs({
  options: {
    shops: { type: 'string', default: 'supabase/seed/shops.json' },
    out: { type: 'string', default: 'supabase/seed.sql' },
  },
});

try {
  const data = loadSeedData(values.shops);
  writeFileSync(values.out, buildSeedSql(data));
  console.log(
    `Wrote ${values.out}: ${data.venues.length} venues, ${data.events.length} events, ${data.records.length} shops`,
  );
} catch (error) {
  console.error(`build-seed failed: ${(error as Error).message}`);
  process.exit(1);
}
