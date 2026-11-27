import {
  dayFromForm,
  describePeriods,
  parseTime,
  weekFromForm,
  weekToForm,
} from '../hours';

const day = (...periods: [string, string, boolean?][]) => ({
  closed: false,
  periods: periods.map(([open, close, overnight = false]) => ({
    open,
    close,
    overnight,
  })),
});

describe('hours editor', () => {
  it('reads times as minutes after midnight', () => {
    expect(parseTime('09:30')).toBe(570);
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('')).toBeNull();
  });

  it('needs closing after opening', () => {
    expect(dayFromForm(day(['09:00', '17:00']))).toEqual({
      periods: [{ open: 540, close: 1020 }],
      errors: [null],
    });
    expect(dayFromForm(day(['17:00', '09:00'])).errors).toEqual([
      'errCloseBeforeOpen',
    ]);
    expect(dayFromForm(day(['09:00', '09:00'])).errors).toEqual([
      'errCloseBeforeOpen',
    ]);
  });

  it('runs past midnight only when the box is ticked, and never past 24 hours', () => {
    expect(dayFromForm(day(['20:00', '02:00', true])).periods).toEqual([
      { open: 1200, close: 1560 },
    ]);
    expect(dayFromForm(day(['20:00', '00:00', true])).periods).toEqual([
      { open: 1200, close: 1440 },
    ]);
    expect(dayFromForm(day(['09:00', '10:00', true])).errors).toEqual([
      'errOvernightTooLong',
    ]);
  });

  it('flags missing times and overlaps, and allows a closed day', () => {
    expect(dayFromForm(day(['09:00', ''])).errors).toEqual(['errMissingTime']);
    expect(
      dayFromForm(day(['09:00', '13:00'], ['12:00', '17:00'])).errors,
    ).toEqual([null, 'errOverlap']);
    expect(
      dayFromForm(day(['09:00', '12:00'], ['13:00', '17:00'])).periods,
    ).toHaveLength(2);
    expect(dayFromForm({ closed: true, periods: [] })).toEqual({
      periods: [],
      errors: [],
    });
  });

  it('round-trips a week, past-midnight hours included', () => {
    const hours = {
      0: [],
      1: [{ open: 540, close: 1020 }],
      2: [
        { open: 540, close: 720 },
        { open: 780, close: 1020 },
      ],
      3: [],
      4: [],
      5: [{ open: 1200, close: 1560 }],
      6: [{ open: 1080, close: 1440 }],
    };
    expect(weekFromForm(weekToForm(hours)).hours).toEqual(hours);
  });

  it('starts an unknown week empty, so nothing saves until each day is filled or closed', () => {
    const result = weekFromForm(weekToForm(null));
    expect(result.hours).toBeNull();
    expect(result.errors[1]).toEqual(['errMissingTime']);
  });

  it('describes hours in the page language', () => {
    expect(describePeriods([{ open: 540, close: 1560 }], 'en')).toBe(
      '9:00 AM – 2:00 AM',
    );
  });
});
