import { SECOND_LOCALE, type LocaleCode } from '../domain/types';

/**
 * The app's locales. The second one comes from SECOND_LOCALE in src/domain/types.ts.
 * To switch Spanish for Korean: set SECOND_LOCALE to 'ko', add locales/ko.json and point
 * the second-locale import in resources.ts at it.
 */
export const LOCALES: readonly LocaleCode[] = ['en', SECOND_LOCALE];

export const DEFAULT_LOCALE: LocaleCode = 'en';

/** Event and shop times are always shown in Los Angeles time. */
export const DISPLAY_TIME_ZONE = 'America/Los_Angeles';

export function isLocale(code: string | null | undefined): code is LocaleCode {
  return LOCALES.includes(code as LocaleCode);
}
