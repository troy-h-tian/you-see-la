// Used by scripts/db/test.sh: the shops anon reads from public_shops, mapped by the app's own row
// mapper, must equal the bundled fixture shops, base scores included.
import { deepStrictEqual } from 'node:assert';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { fromShopRow } from '../../src/data/rows';
import { shopSchema } from '../../src/data/schema';

const [rowsPath, jsonPath] = process.argv.slice(2);
if (!rowsPath || !jsonPath) {
  console.error('usage: compare.ts <public_shops rows.json> <shops.json>');
  process.exit(2);
}
const fromDatabase = z
  .array(z.unknown())
  .parse(JSON.parse(readFileSync(rowsPath, 'utf8')))
  .map(fromShopRow);
const fromJson = z
  .array(shopSchema)
  .parse(JSON.parse(readFileSync(jsonPath, 'utf8')))
  .sort((a, b) => a.id.localeCompare(b.id));
deepStrictEqual(fromDatabase, fromJson);
console.log(
  `db:test: the database and the JSON give the same ${fromJson.length} shops`,
);
