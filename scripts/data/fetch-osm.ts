// npm run data:fetch (part 1): one Overpass query for the corridor, saved to data/raw/osm-<date>.json.
// Follows the Overpass usage policy: a single query per run, a descriptive User-Agent, and a server timeout.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CORRIDOR_BBOX, OVERPASS_URL, USER_AGENT } from './config';

const { south, west, north, east } = CORRIDOR_BBOX;
const box = `(${south},${west},${north},${east})`;
const query = `[out:json][timeout:120];
(
  nwr["name"]["shop"]${box};
  nwr["name"]["amenity"~"^(restaurant|cafe|fast_food|bar|ice_cream|bakery)$"]${box};
  nwr["name"]["craft"]${box};
  nwr["name"]["tourism"="gallery"]${box};
);
out center tags;`;

async function main() {
  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: {
      'User-Agent': USER_AGENT,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!response.ok)
    throw new Error(
      `Overpass returned ${response.status} ${response.statusText}`,
    );
  const body = (await response.json()) as { elements?: unknown[] };
  const date = new Date().toISOString().slice(0, 10);
  mkdirSync('data/raw', { recursive: true });
  const path = `data/raw/osm-${date}.json`;
  writeFileSync(path, `${JSON.stringify(body, null, 1)}\n`);
  console.log(
    `OpenStreetMap: ${body.elements?.length ?? 0} elements saved to ${path}`,
  );
}

main().catch((error: unknown) => {
  console.error(`fetch-osm failed: ${(error as Error).message}`);
  process.exit(1);
});
