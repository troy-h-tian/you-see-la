// Conversions between OSM opening_hours, WeeklyHours and the hand-editable "Mon-Fri 11:00-19:00; Sun closed" format.
import OpeningHours from 'opening_hours';
import type { WeeklyHours } from '../../../src/domain/types';

type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const days: Day[] = [0, 1, 2, 3, 4, 5, 6];
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** A period that runs past midnight by less than this stays on its start day (close > 1440). */
const overnightLimit = 6 * 60;

function emptyWeek(): WeeklyHours {
  return { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
}

/**
 * Parses an OSM opening_hours value into WeeklyHours, or returns null when it can't be parsed,
 * depends on holidays or sunrise, or never opens. Evaluated over a fixed reference week with no
 * DST change, in local wall-clock time, so the result doesn't depend on the machine's time zone.
 */
export function parseOsmHours(value: string): WeeklyHours | null {
  let schedule: OpeningHours;
  try {
    schedule = new OpeningHours(value, null, 0);
  } catch {
    return null;
  }
  // Sunday 4 to Sunday 11 January 2026, plus a day so Saturday-night periods finish.
  const from = new Date(2026, 0, 4);
  const to = new Date(2026, 0, 12);
  let intervals: [Date, Date, boolean, string | undefined][];
  try {
    intervals = schedule.getOpenIntervals(from, to);
  } catch {
    return null;
  }
  const week = emptyWeek();
  const dayStart = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const minuteOf = (date: Date, base: number) =>
    Math.round((date.getTime() - base) / 60000);

  for (const [start, end, unsure] of intervals) {
    if (unsure) return null;
    let cursor = start;
    while (cursor < end) {
      const base = dayStart(cursor);
      const offset = Math.round((base - from.getTime()) / 86400000);
      if (offset > 6) break;
      const day = days[offset] as Day;
      const open = minuteOf(cursor, base);
      const close = minuteOf(end, base);
      if (close <= 1440 || close - 1440 < overnightLimit) {
        week[day].push({ open, close });
        break;
      }
      week[day].push({ open, close: 1440 });
      cursor = new Date(base + 86400000);
    }
  }
  // A period that starts at midnight and only continues the previous evening is already counted there.
  for (const day of days) {
    const previous = week[((day + 6) % 7) as Day];
    const carried = previous.some((period) => period.close > 1440);
    if (carried) {
      const carryEnd =
        Math.max(...previous.map((period) => period.close)) - 1440;
      week[day] = week[day].filter(
        (period) => !(period.open === 0 && period.close === carryEnd),
      );
    }
  }
  return days.some((day) => week[day].length > 0) ? week : null;
}

function clock(minutes: number) {
  const wrapped = minutes % 1440;
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
}

/** Formats WeeklyHours as "Mon-Fri 11:00-19:00; Sat 10:00-22:00; Sun closed", grouping equal consecutive days from Monday. */
export function formatHours(hours: WeeklyHours): string {
  const order: Day[] = [1, 2, 3, 4, 5, 6, 0];
  const describe = (day: Day) =>
    hours[day].length === 0
      ? 'closed'
      : hours[day].map((p) => `${clock(p.open)}-${clock(p.close)}`).join(',');
  const groups: { first: Day; last: Day; text: string }[] = [];
  for (const day of order) {
    const text = describe(day);
    const current = groups[groups.length - 1];
    if (current && current.text === text) current.last = day;
    else groups.push({ first: day, last: day, text });
  }
  return groups
    .map(
      ({ first, last, text }) =>
        `${dayNames[first]}${first === last ? '' : `-${dayNames[last]}`} ${text}`,
    )
    .join('; ');
}

function parseClock(text: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!match) return null;
  const hoursPart = Number(match[1]);
  const minutesPart = Number(match[2]);
  if (hoursPart > 24 || minutesPart > 59) return null;
  return hoursPart * 60 + minutesPart;
}

/**
 * Parses the hand-editable format. Throws an Error naming the problem. Days not mentioned are closed.
 * A close time at or before the open time means the period ends after midnight ("Fri 18:00-01:00").
 */
export function parseHoursText(text: string): WeeklyHours {
  const week = emptyWeek();
  const seen = new Set<Day>();
  for (const part of text
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)) {
    const match = /^([A-Za-z]{3})(?:-([A-Za-z]{3}))?\s+(.+)$/.exec(part);
    if (!match)
      throw new Error(
        `can't read "${part}"; expected like "Mon-Fri 11:00-19:00"`,
      );
    const first = dayNames.findIndex(
      (name) => name.toLowerCase() === match[1]!.toLowerCase(),
    );
    const last = match[2]
      ? dayNames.findIndex(
          (name) => name.toLowerCase() === match[2]!.toLowerCase(),
        )
      : first;
    if (first < 0 || last < 0)
      throw new Error(
        `unknown day in "${part}"; use Mon Tue Wed Thu Fri Sat Sun`,
      );
    const spec = match[3]!.trim();
    const periods: { open: number; close: number }[] = [];
    if (spec.toLowerCase() !== 'closed') {
      for (const range of spec.split(',').map((item) => item.trim())) {
        const [openText, closeText] = range.split('-');
        const open = parseClock(openText ?? '');
        let close = parseClock(closeText ?? '');
        if (open === null || close === null)
          throw new Error(`can't read the time range "${range}" in "${part}"`);
        if (close <= open) close += 1440;
        periods.push({ open, close });
      }
    }
    const span: Day[] = [];
    for (let index = first; ; index = (index + 1) % 7) {
      span.push(index as Day);
      if (index === last) break;
    }
    for (const day of span) {
      if (seen.has(day))
        throw new Error(`${dayNames[day]} is listed twice in "${text}"`);
      seen.add(day);
      week[day] = periods.map((period) => ({ ...period }));
    }
  }
  return week;
}
