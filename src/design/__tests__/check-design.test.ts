import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = join(__dirname, '../../../scripts/check-design.ts');

function run(source: string) {
  const dir = mkdtempSync(join(tmpdir(), 'check-design-'));
  writeFileSync(join(dir, 'Screen.tsx'), source);
  try {
    execFileSync(
      process.execPath,
      ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', script, dir],
      {
        stdio: 'pipe',
      },
    );
    return 'pass';
  } catch {
    return 'fail';
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

it.each([
  ['a hex color', "const s = { color: '#A4441F' };"],
  ['a short hex color', "const s = { backgroundColor: '#fff' };"],
  ['an rgba color', "const s = { color: 'rgba(0, 0, 0, 0.5)' };"],
  ['a numeric fontSize', 'const s = { fontSize: 14 };'],
  ['a numeric padding', 'const s = { paddingHorizontal: 12 };'],
  ['a numeric margin', 'const s = { marginTop: 8 };'],
  ['a numeric borderRadius', 'const s = { borderTopLeftRadius: 6 };'],
  ['a decimal size', 'const s = { letterSpacing: 0.5 };'],
])('fails on %s', (_name, source) => {
  expect(run(source)).toBe('fail');
});

it.each([
  [
    'token sizes',
    'const s = { padding: space.lg, borderRadius: radius.md, color: color.text };',
  ],
  ['zero spacing', 'const s = { margin: 0 };'],
  ['percent widths', "const s = { width: '100%' };"],
])('passes %s', (_name, source) => {
  expect(run(source)).toBe('pass');
});
