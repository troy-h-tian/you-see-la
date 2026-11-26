// npm run data:candidates: newest raw files → data/candidates.csv. No network access.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import {
  CANDIDATE_COLUMNS,
  buildCandidates,
  type OsmElement,
} from './lib/candidates';
import { parseCsv, toCsv } from './lib/csv';

function newest(prefix: string, extension: string) {
  const files = readdirSync('data/raw')
    .filter((name) => name.startsWith(prefix) && name.endsWith(extension))
    .sort();
  const file = files[files.length - 1];
  if (!file)
    throw new Error(
      `no data/raw/${prefix}*${extension}; run npm run data:fetch first`,
    );
  return {
    path: `data/raw/${file}`,
    date: file.slice(prefix.length, prefix.length + 10),
  };
}

try {
  const osmFile = newest('osm-', '.json');
  const lacityFile = newest('lacity-', '.csv');
  const osm = (
    JSON.parse(readFileSync(osmFile.path, 'utf8')) as { elements: OsmElement[] }
  ).elements;
  const { rows, summary } = buildCandidates({
    osm,
    lacity: parseCsv(readFileSync(lacityFile.path, 'utf8')),
    chains: readFileSync('data/chains.txt', 'utf8'),
    retrievedOn: osmFile.date,
  });
  writeFileSync('data/candidates.csv', toCsv(CANDIDATE_COLUMNS, rows));
  console.log(
    `Fetched: ${summary.osmFetched} OpenStreetMap elements, ${summary.lacityFetched} LA City businesses`,
  );
  console.log(`Matched across sources: ${summary.matched}`);
  for (const [reason, count] of Object.entries(summary.dropped))
    console.log(`Dropped (${reason}): ${count}`);
  console.log(
    `Kept: ${summary.kept}, of which ${summary.keptWithHours} have hours`,
  );
  for (const note of summary.loosened) console.log(`Loosened: ${note}`);
  if (summary.kept < 15) console.warn('Warning: fewer than 15 shops kept.');
} catch (error) {
  console.error(`build-candidates failed: ${(error as Error).message}`);
  process.exit(1);
}
