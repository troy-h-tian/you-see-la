// npm run data:import [csv]: candidate rows with keep = y → src/data/shops.json. Writes nothing if any row is bad.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { parseCsv } from './lib/csv';
import { importShops } from './lib/importer';

try {
  const path = process.argv[2] ?? 'data/candidates.csv';
  const interests = JSON.parse(
    readFileSync('src/data/interests.json', 'utf8'),
  ) as { id: string }[];
  const shops = importShops(parseCsv(readFileSync(path, 'utf8')), {
    knownInterests: new Set(interests.map((interest) => interest.id)),
    reviewedOn: new Date().toISOString().slice(0, 10),
  });
  const temp = 'src/data/shops.json.tmp';
  writeFileSync(temp, `${JSON.stringify(shops, null, 2)}\n`);
  renameSync(temp, 'src/data/shops.json');
  console.log(
    `Imported ${shops.length} shops from ${path} into src/data/shops.json`,
  );
} catch (error) {
  console.error(`import-shops failed: ${(error as Error).message}`);
  process.exit(1);
}
