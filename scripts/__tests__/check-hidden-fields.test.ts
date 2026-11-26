import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findHiddenFieldUses } from '../check-hidden-fields';

describe('check-hidden-fields', () => {
  let root: string;
  const write = (path: string, text: string) => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'hidden-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('passes the repo as it is', () => {
    expect(findHiddenFieldUses(process.cwd())).toEqual([]);
  });

  it('flags the field in a screen, with the line', () => {
    write(
      'src/features/map/Card.tsx',
      'const a = 1;\nconst b = shop.communityBoost;\n',
    );
    expect(findHiddenFieldUses(root)).toEqual(['src/features/map/Card.tsx:2']);
  });

  it('allows ranking, types, data, the pipeline and tests', () => {
    write('src/domain/ranking.ts', 'shop.communityBoost');
    write('src/domain/types.ts', 'communityBoost: number');
    write('src/data/shops.json', '{"communityBoost": 0}');
    write('scripts/data/lib/importer.ts', 'communityBoost: 0');
    write('src/state/__tests__/store.test.ts', 'communityBoost');
    write('app/thing.test.tsx', 'communityBoost');
    expect(findHiddenFieldUses(root)).toEqual([]);
  });

  it('flags other domain modules too', () => {
    write('src/domain/alerts.ts', 'shop.communityBoost');
    expect(findHiddenFieldUses(root)).toEqual(['src/domain/alerts.ts:1']);
  });
});
