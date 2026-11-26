/// <reference types="node" />
// npm run check:hidden: communityBoost is internal. It may appear only where the data is defined,
// built or ranked, and in tests. Anywhere else it could leak into the UI, logs or copy.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const FIELD = 'communityBoost';
const SCANNED = ['app', 'src', 'scripts'];
const ALLOWED = [
  /^src\/domain\/types\.ts$/,
  /^src\/domain\/ranking\.ts$/,
  /^src\/data\//,
  /^scripts\/data\//,
  /^scripts\/check-hidden-fields\.ts$/,
  /(^|\/)__tests__\//,
  /(^|\/)__testutils__\//,
  /\.test\.[jt]sx?$/,
];

function files(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    const path = join(dir, name);
    if (name === 'node_modules') return [];
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

export function findHiddenFieldUses(root: string): string[] {
  const problems: string[] = [];
  for (const top of SCANNED) {
    for (const path of files(join(root, top))) {
      const rel = relative(root, path).split(sep).join('/');
      if (
        !/\.(ts|tsx|js|jsx|json)$/.test(rel) ||
        ALLOWED.some((pattern) => pattern.test(rel))
      )
        continue;
      readFileSync(path, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (line.includes(FIELD)) problems.push(`${rel}:${index + 1}`);
        });
    }
  }
  return problems;
}

if (process.argv[1]?.endsWith('check-hidden-fields.ts')) {
  const problems = findHiddenFieldUses(process.argv[2] ?? process.cwd());
  if (problems.length > 0) {
    console.error(
      `check-hidden-fields: ${FIELD} is internal; only src/domain/ranking.ts may read it.`,
    );
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log(`check-hidden-fields: ${FIELD} stays internal.`);
}
