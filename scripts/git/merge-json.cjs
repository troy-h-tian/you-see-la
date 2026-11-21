// Merge independent JSON key changes from Git's three conflict stages.
const { execFileSync } = require('node:child_process');
const { writeFileSync } = require('node:fs');
const { isDeepStrictEqual } = require('node:util');

function readStage(stage, path) {
  return JSON.parse(execFileSync('git', ['show', `:${stage}:${path}`], { encoding: 'utf8' }));
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function merge(base, main, task, path) {
  if (isDeepStrictEqual(main, task)) return main;
  if (isDeepStrictEqual(main, base)) return task;
  if (isDeepStrictEqual(task, base)) return main;

  if (isObject(main) && isObject(task) && (base === undefined || isObject(base))) {
    const keys = new Set([...Object.keys(main), ...Object.keys(task), ...Object.keys(base ?? {})]);
    return Object.fromEntries(
      [...keys]
        .map((key) => {
          const values = [base, main, task].map((side) =>
            side && Object.hasOwn(side, key) ? side[key] : undefined,
          );
          return [key, merge(...values, `${path}.${key}`)];
        })
        .filter(([, value]) => value !== undefined),
    );
  }

  throw new Error(`Both branches changed ${path}`);
}

const path = process.argv[2];
try {
  const merged = merge(readStage(1, path), readStage(2, path), readStage(3, path), path);
  writeFileSync(path, `${JSON.stringify(merged, null, 2)}\n`);
} catch (error) {
  process.stderr.write(`Cannot merge ${path}: ${error.message}\n`);
  process.exitCode = 1;
}
