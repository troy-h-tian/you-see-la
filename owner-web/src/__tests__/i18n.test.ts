import { LOCALES, missingKeys, pickLocale, plural, translate } from '../i18n';

const banned =
  /discover|unlock|seamless|elevate|curated|hidden gem|vibrant|journey|amazing|!/i;

describe('owner page copy', () => {
  it('has every key in every language', () => {
    expect(missingKeys()).toEqual([]);
  });

  it('keeps to the voice guide', () => {
    for (const locale of LOCALES) {
      for (const key of [
        'pageTitle',
        'invalidBody',
        'sentForReview',
        'cardSteps',
        'hoursHint',
      ] as const) {
        expect(translate(locale, key)).not.toMatch(banned);
      }
    }
  });

  it('picks the browser language when we have it', () => {
    expect(pickLocale(['es-MX', 'en-US'])).toBe('es');
    expect(pickLocale(['ko-KR'])).toBe('en');
  });

  it('fills variables and plurals', () => {
    expect(translate('en', 'todayTitle', { date: 'Friday' })).toBe(
      'Today, Friday',
    );
    expect(plural('en', 'weekCheckins', 1)).toBe('1 visitor checked in.');
    expect(plural('es', 'weekCheckins', 3)).toBe(
      '3 visitantes registraron su visita.',
    );
  });
});
