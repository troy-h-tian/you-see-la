import type { WeeklyHours } from './types';

/** Shop hours are always read in Los Angeles time, wherever the phone is. */
export const SHOP_TIME_ZONE = 'America/Los_Angeles';

export type OpenStatus = 'open' | 'closed' | 'unknown';

type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

interface LocalTime {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
  weekday: Weekday;
  /** Minutes after local midnight. */
  minutes: number;
}

const WEEKDAYS: Record<string, Weekday> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};
const MINUTES_PER_DAY = 1440;

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: SHOP_TIME_ZONE,
  hourCycle: 'h23',
  weekday: 'short',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
});

function localTime(date: Date): LocalTime {
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: WEEKDAYS[parts.weekday ?? 'Sun'] ?? 0,
    minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute),
  };
}

/**
 * The instant at a Los Angeles wall-clock time, `minutes` after midnight on the given date.
 * Minutes past 1440 roll into the next days. Two passes settle the offset across DST changes.
 */
function instantAt(
  year: number,
  month: number,
  day: number,
  minutes: number,
): Date {
  const wall = Date.UTC(year, month - 1, day, 0, minutes);
  let guess = wall;
  for (let pass = 0; pass < 2; pass += 1) {
    const seen = localTime(new Date(guess));
    const seenWall = Date.UTC(
      seen.year,
      seen.month - 1,
      seen.day,
      0,
      seen.minutes,
    );
    guess += wall - seenWall;
  }
  return new Date(guess);
}

/** Noon on the Los Angeles calendar day containing `date`. */
export function noonInLosAngeles(date: Date): Date {
  const { year, month, day } = localTime(date);
  return instantAt(year, month, day, MINUTES_PER_DAY / 2);
}

interface Window {
  /** Day offset from today of the day the period belongs to (-1 is yesterday). */
  dayOffset: number;
  open: number;
  close: number;
}

/** Today's periods, plus yesterday's periods that run past midnight, in minutes from today's midnight. */
function windowsAround(
  hours: WeeklyHours,
  weekday: Weekday,
  fromDay: number,
  toDay: number,
): Window[] {
  const windows: Window[] = [];
  for (let offset = fromDay; offset <= toDay; offset += 1) {
    const day = (((weekday + offset) % 7) + 7) % 7;
    for (const period of hours[day as Weekday]) {
      windows.push({
        dayOffset: offset,
        open: offset * MINUTES_PER_DAY + period.open,
        close: offset * MINUTES_PER_DAY + period.close,
      });
    }
  }
  return windows.sort((a, b) => a.open - b.open);
}

/** The open period containing `date`, if any. A shop is closed at exactly its closing minute. */
function currentWindow(hours: WeeklyHours, now: LocalTime): Window | null {
  return (
    windowsAround(hours, now.weekday, -1, 0).find(
      (window) => window.open <= now.minutes && now.minutes < window.close,
    ) ?? null
  );
}

/** 'unknown' when the shop's hours aren't listed. Never guesses. */
export function openStatusAt(
  hours: WeeklyHours | null,
  date: Date,
): OpenStatus {
  if (!hours) return 'unknown';
  return currentWindow(hours, localTime(date)) ? 'open' : 'closed';
}

/** When the current open period ends, or null if the shop is closed now or its hours are unknown. */
export function closesAt(hours: WeeklyHours | null, date: Date): Date | null {
  if (!hours) return null;
  const now = localTime(date);
  const window = currentWindow(hours, now);
  return window ? instantAt(now.year, now.month, now.day, window.close) : null;
}

/** When the shop next opens, within the coming week. Null if it's open now, never opens, or its hours are unknown. */
export function opensNext(hours: WeeklyHours | null, date: Date): Date | null {
  if (!hours) return null;
  const now = localTime(date);
  if (currentWindow(hours, now)) return null;
  const next = windowsAround(hours, now.weekday, 0, 7).find(
    (window) => window.open > now.minutes,
  );
  return next ? instantAt(now.year, now.month, now.day, next.open) : null;
}

/** The listed windows that touch today's date in Los Angeles, including overnight hours. */
export function todaysHours(hours: WeeklyHours, date: Date) {
  const { weekday, year, month, day } = localTime(date);
  return windowsAround(hours, weekday, -1, 0)
    .filter((window) => window.close > 0)
    .map((window) => ({
      open: instantAt(year, month, day, Math.max(0, window.open)),
      close: instantAt(year, month, day, window.close),
    }));
}
