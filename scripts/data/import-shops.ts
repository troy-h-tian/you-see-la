// npm run data:import [csv]: candidate rows with keep = y → supabase/seed/shops.json (full records, for the
// database) and src/data/shops.json (the public shape the app bundles). Writes nothing if any row is bad.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseCsv } from './lib/csv';
import { importShops } from './lib/importer';
import { toPublicShop } from './lib/record';

const RECORDS_PATH = 'supabase/seed/shops.json';
const BUNDLE_PATH = 'src/data/shops.json';

function writeJson(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(`${path}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(`${path}.tmp`, path);
}

try {
  const path = process.argv[2] ?? 'data/candidates.csv';
  const interests = JSON.parse(
    readFileSync('src/data/interests.json', 'utf8'),
  ) as { id: string }[];
  const records = importShops(parseCsv(readFileSync(path, 'utf8')), {
    knownInterests: new Set(interests.map((interest) => interest.id)),
    reviewedOn: new Date().toISOString().slice(0, 10),
  });
  writeJson(RECORDS_PATH, records);
  writeJson(BUNDLE_PATH, records.map(toPublicShop));
  console.log(
    `Imported ${records.length} shops from ${path} into ${RECORDS_PATH} and ${BUNDLE_PATH}`,
  );
} catch (error) {
  console.error(`import-shops failed: ${(error as Error).message}`);
  process.exit(1);
}
