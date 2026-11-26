// i18n setup. Import this module once, from app/_layout.tsx, before any screen renders.
// Plurals need Intl.PluralRules, which some Hermes builds lack; the polyfill only installs itself when missing.
import 'intl-pluralrules/polyfill';
import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { LocaleCode } from '../domain/types';
import { useAppStore } from '../state/store';
import { DEFAULT_LOCALE, isLocale } from './config';
import { resources } from './resources';

/** The phone's first language if the app supports it, otherwise English. */
export function deviceLocale(): LocaleCode {
  const code = getLocales()[0]?.languageCode;
  return isLocale(code) ? code : DEFAULT_LOCALE;
}

export const i18n = createInstance();
const initial = deviceLocale();

void i18n.use(initReactI18next).init({
  resources,
  lng: initial,
  fallbackLng: DEFAULT_LOCALE,
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});
useAppStore.getState().setLocale(initial);

/** Switches the language everywhere at once: i18next re-renders every screen and the store remembers it. */
export function setLocale(code: LocaleCode): void {
  void i18n.changeLanguage(code);
  useAppStore.getState().setLocale(code);
}
