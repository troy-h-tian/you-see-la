/// <reference types="node" />
// Fails when screen code in app/ or src/features/ uses a raw color or a numeric size instead of tokens.
//
// Limits, since this is a line-based regex check rather than a parser:
// - It sees literals only. `fontSize: someNumber` passes even if someNumber isn't a token.
// - Zero is allowed (`margin: 0`), and so are percentages written as strings ('100%').
// - It checks fontSize, lineHeight, letterSpacing, margin*, padding*, gap, rowGap, columnGap and
//   border*Radius. Widths, heights and flex values aren't checked.
// - Named colors ('red') aren't caught; hex, rgb(), rgba(), hsl() and hsla() are.
// - A literal inside a comment or string is still reported. Move it into tokens rather than suppressing it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const colorPattern = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/;
const sizePattern =
  /\b(?:fontSize|lineHeight|letterSpacing|margin\w*|padding\w*|gap|rowGap|columnGap|border\w*Radius)\s*:\s*-?(?:[1-9]\d*(?:\.\d+)?|0?\.\d*[1-9]\d*)\b/;

function sourceFiles(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(?:ts|tsx|js|jsx)$/.test(name) ? [path] : [];
  });
}

const roots = process.argv.slice(2);
const dirs = roots.length > 0 ? roots : ['app', 'src/features'];
const problems: string[] = [];

for (const file of dirs.flatMap(sourceFiles)) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      const where = `${relative(process.cwd(), file)}:${index + 1}`;
      if (colorPattern.test(line))
        problems.push(`${where} raw color: ${line.trim()}`);
      if (sizePattern.test(line))
        problems.push(`${where} numeric size: ${line.trim()}`);
    });
}

if (problems.length > 0) {
  console.error(
    `check-design: use tokens from src/design/tokens.ts.\n${problems.join('\n')}`,
  );
  process.exit(1);
}
console.log(`check-design: ${dirs.join(', ')} use tokens only.`);
