/// <reference types="node" />
// npm run check:hidden: the community boost is internal. The app (app/, src/) never sees it: it gets a
// rounded baseScore instead. The boost may appear only in the data pipeline, the database scripts and
// tests (and in supabase/, which isn't bundled). Anywhere else it could leak into the UI, logs or copy.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const FIELDS = ['communityBoost', 'community_boost'];
const SCANNED = ['app', 'src', 'scripts'];
const ALLOWED = [
  /^scripts\/data\//,
  /^scripts\/db\//,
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
          if (FIELDS.some((field) => line.includes(field)))
            problems.push(`${rel}:${index + 1}`);
        });
    }
  }
  return problems;
}

if (process.argv[1]?.endsWith('check-hidden-fields.ts')) {
  const problems = findHiddenFieldUses(process.argv[2] ?? process.cwd());
  if (problems.length > 0) {
    console.error(
      'check-hidden-fields: the community boost is internal; the app reads baseScore instead.',
    );
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log('check-hidden-fields: communityBoost stays internal.');
}
