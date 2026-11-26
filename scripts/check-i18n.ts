// npm run check:i18n [-- --strict]: locale files must match key for key, follow the copy rules in
// AGENTS.md and docs/COPY.md, and (with --strict, at the freeze) contain no [DRAFT] text.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SECOND_LOCALE } from '../src/domain/types';

type Tree = { [key: string]: string | Tree };

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
const BANNED = [
  /\bdiscover/i,
  /\bunlock/i,
  /\bseamless/i,
  /\belevat/i,
  /\bcurated\b/i,
  /\bhidden gems?\b/i,
  /\bvibrant\b/i,
  /\bjourneys?\b/i,
  /\bamazing\b/i,
];
/** "Explore" is banned as a button label; locale values can't tell labels apart, so any value starting with it fails. */
const EXPLORE_LABEL = /^\s*explore\b/i;
const EXCLAMATION = /[!¡]/;
const DRAFT = '[DRAFT]';

export function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, flatten(value, path));
  }
  return out;
}

const baseKey = (key: string) => key.replace(PLURAL_SUFFIX, '');
const variables = (text: string) =>
  [...text.matchAll(/{{\s*(\w+)\s*}}/g)]
    .map((match) => match[1])
    .sort()
    .join(',');

export interface I18nReport {
  errors: string[];
  warnings: string[];
  drafts: number;
}

export function checkLocales(
  en: Tree,
  second: Tree,
  secondCode: string,
  options: { strict: boolean },
): I18nReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const locales = { en: flatten(en), [secondCode]: flatten(second) };
  const bases = Object.fromEntries(
    Object.entries(locales).map(([code, values]) => [
      code,
      new Set(Object.keys(values).map(baseKey)),
    ]),
  );

  for (const [code, other] of [
    ['en', secondCode],
    [secondCode, 'en'],
  ] as const) {
    for (const key of bases[code] ?? []) {
      if (!bases[other]?.has(key))
        errors.push(
          `${other}.json is missing "${key}" (present in ${code}.json)`,
        );
    }
  }

  let drafts = 0;
  for (const [code, values] of Object.entries(locales)) {
    for (const [key, value] of Object.entries(values)) {
      if (!value.trim()) errors.push(`${code}.json "${key}" is empty`);
      if (value.includes(DRAFT)) drafts += 1;
      if (EXCLAMATION.test(value) && !key.startsWith('alert.')) {
        errors.push(
          `${code}.json "${key}" has an exclamation mark; only alert.* may`,
        );
      }
    }
  }

  for (const [key, value] of Object.entries(locales.en)) {
    const banned = BANNED.find((pattern) => pattern.test(value));
    if (banned)
      errors.push(
        `en.json "${key}" uses a banned word (${banned.source}): "${value}"`,
      );
    if (EXPLORE_LABEL.test(value))
      errors.push(`en.json "${key}" uses "Explore" as a label: "${value}"`);
    const translated =
      locales[secondCode]?.[key] ??
      locales[secondCode]?.[`${baseKey(key)}_other`];
    if (
      translated !== undefined &&
      variables(translated) !== variables(value)
    ) {
      errors.push(
        `${secondCode}.json "${key}" uses different {{variables}} than en.json`,
      );
    }
  }

  if (drafts > 0) {
    const message = `${drafts} [DRAFT] values left`;
    if (options.strict) errors.push(message);
    else warnings.push(message);
  }
  return { errors, warnings, drafts };
}

if (process.argv[1]?.endsWith('check-i18n.ts')) {
  const dir = join(process.cwd(), 'src/i18n/locales');
  const read = (code: string) =>
    JSON.parse(readFileSync(join(dir, `${code}.json`), 'utf8')) as Tree;
  const report = checkLocales(read('en'), read(SECOND_LOCALE), SECOND_LOCALE, {
    strict: process.argv.includes('--strict'),
  });
  for (const warning of report.warnings) console.warn(`warning: ${warning}`);
  for (const error of report.errors) console.error(`error: ${error}`);
  console.log(
    `check-i18n: ${report.errors.length} errors, ${report.drafts} [DRAFT] values`,
  );
  if (report.errors.length > 0) process.exit(1);
}
