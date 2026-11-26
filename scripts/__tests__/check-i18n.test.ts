import en from '../../src/i18n/locales/en.json';
import es from '../../src/i18n/locales/es.json';
import { checkLocales } from '../check-i18n';

const run = (english: object, second: object, strict = false) =>
  checkLocales(english as never, second as never, 'es', { strict });

describe('check-i18n', () => {
  it('passes the shipped locale files', () => {
    expect(run(en, es).errors).toEqual([]);
  });

  it('catches a missing key in either direction', () => {
    const { errors } = run(
      { a: { b: 'One', c: 'Two' } },
      { a: { b: 'Uno' }, d: 'Extra' },
    );
    expect(errors).toContain('es.json is missing "a.c" (present in en.json)');
    expect(errors).toContain('en.json is missing "d" (present in es.json)');
  });

  it('treats plural forms as one key, so Spanish can add _many', () => {
    const { errors } = run(
      { n_one: '{{count}} thing', n_other: '{{count}} things' },
      {
        n_one: '{{count}} cosa',
        n_many: '{{count}} cosas',
        n_other: '{{count}} cosas',
      },
    );
    expect(errors).toEqual([]);
  });

  it('catches banned words and "Explore" labels in English', () => {
    const { errors } = run(
      { cta: 'Discover Leimert Park', go: 'Explore' },
      { cta: 'Leimert Park', go: 'Ver' },
    );
    expect(
      errors.some((error) => error.includes('"cta" uses a banned word')),
    ).toBe(true);
    expect(errors.some((error) => error.includes('"go" uses "Explore"'))).toBe(
      true,
    );
  });

  it('allows exclamation marks only in alert.*', () => {
    const { errors } = run(
      { alert: { title: 'Here!' }, shop: { open: 'Open!' } },
      { alert: { title: '¡Aquí!' }, shop: { open: 'Abierto' } },
    );
    expect(errors).toEqual([
      'en.json "shop.open" has an exclamation mark; only alert.* may',
    ]);
  });

  it('catches empty values and mismatched variables', () => {
    const { errors } = run(
      { a: '', b: 'Leave by {{time}}' },
      { a: 'Algo', b: 'Sal pronto' },
    );
    expect(errors).toContain('en.json "a" is empty');
    expect(errors).toContain(
      'es.json "b" uses different {{variables}} than en.json',
    );
  });

  it('warns about [DRAFT] values, and fails on them with --strict', () => {
    expect(run({ a: '[DRAFT] Hi' }, { a: '[DRAFT] Hola' }).warnings).toEqual([
      '2 [DRAFT] values left',
    ]);
    expect(
      run({ a: '[DRAFT] Hi' }, { a: '[DRAFT] Hola' }, true).errors,
    ).toEqual(['2 [DRAFT] values left']);
  });
});
