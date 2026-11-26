import { formatHours, parseHoursText, parseOsmHours } from '../lib/hours';

describe('parseOsmHours', () => {
  it('reads a normal week and leaves unmentioned days closed', () => {
    const hours = parseOsmHours('Mo-Fr 11:00-19:00; Sa 10:00-22:00');
    expect(hours?.[1]).toEqual([{ open: 660, close: 1140 }]);
    expect(hours?.[6]).toEqual([{ open: 600, close: 1320 }]);
    expect(hours?.[0]).toEqual([]);
  });

  it('keeps a past-midnight range on the day it starts', () => {
    const hours = parseOsmHours('Fr 18:00-02:00');
    expect(hours?.[5]).toEqual([{ open: 1080, close: 1560 }]);
    expect(hours?.[6]).toEqual([]);
  });

  it('treats "off" days as closed', () => {
    const hours = parseOsmHours('Mo-Su 09:00-17:00; Tu off');
    expect(hours?.[2]).toEqual([]);
    expect(hours?.[3]).toEqual([{ open: 540, close: 1020 }]);
  });

  it('returns null for text it cannot parse', () => {
    expect(parseOsmHours('call ahead, usually mornings')).toBeNull();
  });

  it('round-trips through the hand-written format', () => {
    const hours = parseOsmHours('Mo-Fr 11:00-19:00; Fr-Sa 18:00-01:00');
    expect(hours).not.toBeNull();
    if (hours) expect(parseHoursText(formatHours(hours))).toEqual(hours);
  });
});

describe('parseHoursText', () => {
  it('reads the documented format', () => {
    const hours = parseHoursText(
      'Mon-Fri 11:00-19:00; Sat 10:00-22:00; Sun closed',
    );
    expect(hours[3]).toEqual([{ open: 660, close: 1140 }]);
    expect(hours[0]).toEqual([]);
  });

  it('reads a close time after midnight as the next day', () => {
    expect(parseHoursText('Fri 18:00-01:00')[5]).toEqual([
      { open: 1080, close: 1500 },
    ]);
  });

  it('explains what is wrong with a bad entry', () => {
    expect(() => parseHoursText('Mon 25:00-26:00')).toThrow(/Mon 25:00-26:00/);
  });
});
