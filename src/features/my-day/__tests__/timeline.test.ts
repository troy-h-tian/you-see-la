import { planConfig } from '@/domain/detour';
import { walkingMinutesExact } from '@/domain/geo';
import {
  EVENT,
  NOON,
  ORIGIN,
  SOFI,
  between,
  fixtureShop,
} from '@/domain/__testutils__/helpers';
import { buildTimeline } from '../timeline';

const minutes = (a: Date, b: Date) => (b.getTime() - a.getTime()) / 60_000;

describe('buildTimeline', () => {
  const first = fixtureShop({
    id: 'a',
    location: between(ORIGIN, SOFI.location, 0.25),
  });
  const second = fixtureShop({
    id: 'b',
    location: between(ORIGIN, SOFI.location, 0.75),
  });

  it('runs now, leave, stops, arrival and the event in order', () => {
    const entries = buildTimeline({
      now: NOON,
      origin: ORIGIN,
      stops: [first, second],
      venue: SOFI,
      event: EVENT,
    });
    expect(entries.map((entry) => entry.kind)).toEqual([
      'now',
      'leave',
      'stop',
      'stop',
      'arrive',
      'event',
    ]);
    const arrive = entries[4]!;
    const event = entries[5]!;
    expect(minutes(arrive.at, event.at)).toBe(planConfig.arriveEarlyMinutes);
  });

  it('times each stop from the departure, the walk and earlier dwell', () => {
    const [, leave, stopA, stopB] = buildTimeline({
      now: NOON,
      origin: ORIGIN,
      stops: [first, second],
      venue: SOFI,
      event: EVENT,
    });
    const walkA = walkingMinutesExact(ORIGIN, first.location);
    const walkB = walkA + walkingMinutesExact(first.location, second.location);
    expect(minutes(leave!.at, stopA!.at)).toBe(Math.ceil(walkA));
    expect(minutes(leave!.at, stopB!.at)).toBe(
      Math.ceil(walkB) + planConfig.dwellMinutes,
    );
  });

  it('leaves now and arrives later when leave-by has passed', () => {
    const now = new Date('2028-07-22T17:45:00-07:00');
    const entries = buildTimeline({
      now,
      origin: ORIGIN,
      stops: [first],
      venue: SOFI,
      event: EVENT,
    });
    expect(entries[0]).toMatchObject({ kind: 'leave', late: true, at: now });
    const arrive = entries.find((entry) => entry.kind === 'arrive')!;
    expect(arrive).toMatchObject({ late: true });
    expect(arrive.at.getTime()).toBeGreaterThan(
      new Date(EVENT.startsAt).getTime() -
        planConfig.arriveEarlyMinutes * 60_000,
    );
  });
});
