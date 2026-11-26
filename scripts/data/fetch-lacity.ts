// npm run data:fetch (part 2): active LA City businesses in the corridor ZIPs, saved to data/raw/lacity-<date>.csv.
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseCsv } from './lib/csv';
import { LACITY_URL, LACITY_ZIPS, USER_AGENT } from './config';

async function main() {
  const where = `(${LACITY_ZIPS.map((zip) => `starts_with(zip_code, '${zip}')`).join(' OR ')}) AND location_end_date IS NULL`;
  const url = `${LACITY_URL}?$where=${encodeURIComponent(where)}&$limit=50000&$order=location_account`;
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok)
    throw new Error(
      `data.lacity.org returned ${response.status} ${response.statusText}`,
    );
  const text = await response.text();
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync('data/raw', { recursive: true });
  const path = `data/raw/lacity-${date}.csv`;
  writeFileSync(path, text);
  console.log(
    `LA City: ${parseCsv(text).length} active businesses saved to ${path}`,
  );
}

main().catch((error: unknown) => {
  console.error(`fetch-lacity failed: ${(error as Error).message}`);
  process.exit(1);
});
