// The hours editor's model. The database stores the app's shape: minutes after midnight by weekday
// (Sunday is 0), with a close past 1440 for hours that run past midnight. The editor shows times
// as HH:MM with a "closes after midnight" box.
import type { MessageKey } from './i18n';

export interface Period {
  open: number;
  close: number;
}
export type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type WeeklyHours = Record<Day, Period[]>;

export interface PeriodForm {
  open: string;
  close: string;
  overnight: boolean;
}
export interface DayForm {
  closed: boolean;
  periods: PeriodForm[];
}
export type WeekForm = Record<Day, DayForm>;

/** Monday first, the way the week reads on a shop door. */
export const DAY_ORDER: readonly Day[] = [1, 2, 3, 4, 5, 6, 0];
export const MAX_PERIODS = 3;
const DAY_MINUTES = 1440;

export const emptyPeriod = (): PeriodForm => ({
  open: '',
  close: '',
  overnight: false,
});

export function parseTime(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

export function formatTime(minutes: number): string {
  const inDay = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${String(Math.floor(inDay / 60)).padStart(2, '0')}:${String(inDay % 60).padStart(2, '0')}`;
}

export function periodToForm(period: Period): PeriodForm {
  return {
    open: formatTime(period.open),
    close: formatTime(period.close),
    overnight:
      period.close > DAY_MINUTES ||
      (period.close === DAY_MINUTES && period.open > 0),
  };
}

export function dayToForm(periods: readonly Period[] | null): DayForm {
  if (periods === null) return { closed: false, periods: [emptyPeriod()] };
  return periods.length === 0
    ? { closed: true, periods: [emptyPeriod()] }
    : { closed: false, periods: periods.map(periodToForm) };
}

export function weekToForm(hours: WeeklyHours | null): WeekForm {
  const form = {} as WeekForm;
  for (const day of DAY_ORDER) form[day] = dayToForm(hours ? hours[day] : null);
  return form;
}

export type PeriodErrors = (MessageKey | null)[];

export interface DayResult {
  periods: Period[] | null;
  errors: PeriodErrors;
}

/** One day's periods, checked: both times, close after open (or after midnight), no overlaps. */
export function dayFromForm(day: DayForm): DayResult {
  if (day.closed) return { periods: [], errors: [] };
  const errors: PeriodErrors = day.periods.map(() => null);
  const periods: (Period & { index: number })[] = [];
  day.periods.forEach((form, index) => {
    const open = parseTime(form.open);
    const close = parseTime(form.close);
    if (index >= MAX_PERIODS) errors[index] = 'errTooMany';
    else if (open === null || close === null) errors[index] = 'errMissingTime';
    else if (form.overnight && close >= open)
      errors[index] = 'errOvernightTooLong';
    else if (!form.overnight && close <= open)
      errors[index] = 'errCloseBeforeOpen';
    else
      periods.push({
        open,
        close: form.overnight ? close + DAY_MINUTES : close,
        index,
      });
  });
  periods.sort((a, b) => a.open - b.open);
  for (let i = 1; i < periods.length; i++) {
    const previous = periods[i - 1]!;
    const current = periods[i]!;
    if (current.open < previous.close) errors[current.index] = 'errOverlap';
  }
  const ok = errors.every((error) => error === null);
  return {
    periods: ok ? periods.map(({ open, close }) => ({ open, close })) : null,
    errors,
  };
}

export interface WeekResult {
  hours: WeeklyHours | null;
  errors: Record<Day, PeriodErrors>;
}

export function weekFromForm(form: WeekForm): WeekResult {
  const hours = {} as WeeklyHours;
  const errors = {} as Record<Day, PeriodErrors>;
  let ok = true;
  for (const day of DAY_ORDER) {
    const result = dayFromForm(form[day]);
    errors[day] = result.errors;
    if (result.periods) hours[day] = result.periods;
    else ok = false;
  }
  return { hours: ok ? hours : null, errors };
}

/** "9:00 AM – 5:00 PM, 7:00 PM – 2:00 AM" in the page's language. */
export function describePeriods(
  periods: readonly Period[],
  locale: string,
): string {
  const format = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
  const at = (minutes: number) =>
    format.format(Date.UTC(2000, 0, 1, 0, minutes % DAY_MINUTES));
  return periods
    .map((period) => `${at(period.open)} – ${at(period.close)}`)
    .join(', ');
}
