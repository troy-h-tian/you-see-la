import { SECOND_LOCALE } from '../domain/types';
import en from './locales/en.json';
import second from './locales/es.json';

export const resources = {
  en: { translation: en },
  [SECOND_LOCALE]: { translation: second },
};
