import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../../state/store';
import { LOCALES, isLocale } from '../config';
import { formatDay, formatLanguages, formatTime } from '../format';
import { deviceLocale, i18n, setLocale } from '../index';

function Detour({ minutes }: { minutes: number }) {
  const { t } = useTranslation();
  return <Text>{t('myDay.detour', { count: minutes })}</Text>;
}

afterEach(async () => {
  await act(async () => setLocale('en'));
});

describe('i18n', () => {
  it('supports English and the second locale', () => {
    expect(LOCALES).toEqual(['en', 'es']);
    expect(isLocale('es')).toBe(true);
    expect(isLocale('ko')).toBe(false);
    expect(['en', 'es']).toContain(deviceLocale());
  });

  it('switches language at runtime, without a restart, and tells the store', async () => {
    await render(<Detour minutes={4} />);
    expect(screen.getByText('about 4 min extra')).toBeOnTheScreen();
    await act(async () => setLocale('es'));
    expect(screen.getByText('unos 4 min más')).toBeOnTheScreen();
    expect(useAppStore.getState().locale).toBe('es');
  });

  it('renders plurals in both languages', async () => {
    expect(i18n.t('tickets.selected', { count: 1 })).toBe('1 event added');
    expect(i18n.t('tickets.selected', { count: 3 })).toBe('3 events added');
    await i18n.changeLanguage('es');
    expect(i18n.t('tickets.selected', { count: 1 })).toBe('1 evento agregado');
    expect(i18n.t('tickets.selected', { count: 3 })).toBe(
      '3 eventos agregados',
    );
    expect(i18n.t('you.interestCount', { count: 2 })).toBe('2 intereses');
  });

  it('formats times and days in Los Angeles time, in the active locale', () => {
    const start = new Date('2028-07-23T01:00:00Z');
    expect(formatTime(start, 'en')).toMatch(/^6:00\sPM$/);
    expect(formatTime(start, 'es')).toMatch(/^18:00$/);
    expect(formatDay(start, 'en')).toBe('Saturday, July 22');
    expect(formatDay(start, 'es')).toBe('sábado, 22 de julio');
  });

  it('names spoken languages from the locale files', async () => {
    const nameOf = (code: string) =>
      i18n.t(`common.language.${code}`, { defaultValue: code });
    expect(formatLanguages(['en', 'es'], 'en', nameOf)).toBe(
      'English and Spanish',
    );
    await i18n.changeLanguage('es');
    expect(formatLanguages(['en', 'es'], 'es', nameOf)).toBe(
      'inglés y español',
    );
  });
});
