import { closesAt, noonInLosAngeles, openStatusAt, opensNext } from '../hours';
import type { WeeklyHours } from '../types';
import { everyDay } from '../__testutils__/helpers';

const la = (local: string, offset = '-08:00') => new Date(`${local}${offset}`);

// Sunday closed, Monday to Thursday 11:00-19:00, Friday and Saturday 18:00-02:00.
const hours: WeeklyHours = {
  0: [],
  1: [{ open: 660, close: 1140 }],
  2: [{ open: 660, close: 1140 }],
  3: [{ open: 660, close: 1140 }],
  4: [{ open: 660, close: 1140 }],
  5: [{ open: 1080, close: 1560 }],
  6: [{ open: 1080, close: 1560 }],
};

it.each([
  ['2028-07-23T01:00:00Z', '2028-07-22T19:00:00.000Z'],
  ['2026-11-01T08:30:00Z', '2026-11-01T20:00:00.000Z'],
])('finds LA noon on the local date of %s', (event, noon) => {
  expect(noonInLosAngeles(new Date(event)).toISOString()).toBe(noon);
});

describe('openStatusAt', () => {
  it('is unknown when hours are not listed', () => {
    expect(openStatusAt(null, la('2026-01-05T12:00:00'))).toBe('unknown');
  });

  it('reads a normal day in Los Angeles time', () => {
    expect(openStatusAt(hours, la('2026-01-05T12:00:00'))).toBe('open');
    expect(openStatusAt(hours, la('2026-01-05T10:59:00'))).toBe('closed');
  });

  it('is closed at exactly closing time and open at exactly opening time', () => {
    expect(openStatusAt(hours, la('2026-01-05T19:00:00'))).toBe('closed');
    expect(openStatusAt(hours, la('2026-01-05T11:00:00'))).toBe('open');
  });

  it('keeps a past-midnight range open into the next day', () => {
    expect(openStatusAt(hours, la('2026-01-10T01:30:00'))).toBe('open');
    expect(openStatusAt(hours, la('2026-01-11T01:59:00'))).toBe('open');
    expect(openStatusAt(hours, la('2026-01-11T02:00:00'))).toBe('closed');
  });

  it('is closed all day on a closed day', () => {
    expect(openStatusAt(hours, la('2026-01-11T12:00:00'))).toBe('closed');
  });

  it('ignores the phone time zone', () => {
    expect(openStatusAt(hours, new Date('2026-01-05T20:00:00Z'))).toBe('open');
  });
});

describe('closesAt and opensNext', () => {
  it('returns null for unknown hours', () => {
    expect(closesAt(null, la('2026-01-05T12:00:00'))).toBeNull();
    expect(opensNext(null, la('2026-01-05T12:00:00'))).toBeNull();
  });

  it('gives the end of the current period, and null when closed', () => {
    expect(closesAt(hours, la('2026-01-05T12:00:00'))?.toISOString()).toBe(
      '2026-01-06T03:00:00.000Z',
    );
    expect(closesAt(hours, la('2026-01-10T01:00:00'))?.toISOString()).toBe(
      '2026-01-10T10:00:00.000Z',
    );
    expect(closesAt(hours, la('2026-01-11T12:00:00'))).toBeNull();
  });

  it('gives the next opening, skipping closed days, and null when open', () => {
    expect(opensNext(hours, la('2026-01-11T12:00:00'))?.toISOString()).toBe(
      '2026-01-12T19:00:00.000Z',
    );
    expect(opensNext(hours, la('2026-01-05T08:00:00'))?.toISOString()).toBe(
      '2026-01-05T19:00:00.000Z',
    );
    expect(opensNext(hours, la('2026-01-05T12:00:00'))).toBeNull();
  });

  it('returns null when a shop never opens', () => {
    const never: WeeklyHours = {
      0: [],
      1: [],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
    };
    expect(opensNext(never, la('2026-01-05T12:00:00'))).toBeNull();
  });

  it('handles the spring DST change inside a past-midnight period', () => {
    const lateNight = everyDay(1320, 1620); // 22:00 to 03:00
    // Saturday March 7, 2026 at 23:00 PST. Clocks skip 02:00 to 03:00 that night.
    const close = closesAt(lateNight, la('2026-03-07T23:00:00'));
    expect(close?.toISOString()).toBe('2026-03-08T10:00:00.000Z');
    expect(openStatusAt(lateNight, new Date('2026-03-08T09:59:00Z'))).toBe(
      'open',
    );
    expect(openStatusAt(lateNight, new Date('2026-03-08T10:00:00Z'))).toBe(
      'closed',
    );
  });

  it('handles the fall DST change inside a past-midnight period', () => {
    const lateNight = everyDay(1200, 1560); // 20:00 to 02:00
    // Saturday October 31, 2026 at 21:00 PDT. Clocks fall back from 02:00 to 01:00 that night.
    const close = closesAt(lateNight, la('2026-10-31T21:00:00', '-07:00'));
    expect(close?.toISOString()).toBe('2026-11-01T10:00:00.000Z');
  });

  it('finds the next opening after a DST change', () => {
    const mornings = everyDay(540, 1020);
    expect(opensNext(mornings, la('2026-03-08T00:30:00'))?.toISOString()).toBe(
      '2026-03-08T16:00:00.000Z',
    );
  });
});
