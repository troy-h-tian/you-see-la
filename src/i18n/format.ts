import type { LocaleCode, LocalizedText } from '../domain/types';
import { DISPLAY_TIME_ZONE } from './config';

/** "6:00 PM" or "18:00", in Los Angeles time. */
export function formatTime(date: Date, locale: LocaleCode): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: DISPLAY_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/** "Saturday, July 22" or "sábado, 22 de julio", in Los Angeles time. */
export function formatDay(date: Date, locale: LocaleCode): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: DISPLAY_TIME_ZONE,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

/** "Sat" or "sáb", in Los Angeles time. */
export function formatWeekday(date: Date, locale: LocaleCode): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: DISPLAY_TIME_ZONE,
    weekday: 'short',
  }).format(date);
}

/**
 * "English and Spanish" or "inglés y español". `nameOf` looks a code up in the locale files,
 * since Hermes doesn't ship Intl.DisplayNames. Lists fall back to commas where Intl.ListFormat is missing.
 */
export function formatLanguages(
  codes: readonly string[],
  locale: LocaleCode,
  nameOf: (code: string) => string,
): string {
  const names = codes.map(nameOf);
  if (typeof Intl.ListFormat === 'function') {
    return new Intl.ListFormat(locale, {
      style: 'long',
      type: 'conjunction',
    }).format(names);
  }
  return names.join(', ');
}

/** Data text in the active locale, falling back to English, which every record has. */
export function localized(text: LocalizedText, locale: LocaleCode): string {
  return text[locale] ?? text.en;
}
