import {
  bestInsertion,
  detourMinutes,
  leaveBy,
  planConfig,
  routeMinutes,
} from '../detour';
import { walkingMinutes } from '../geo';
import { ORIGIN, SOFI, between } from '../__testutils__/helpers';

const venue = SOFI.location;

describe('detourMinutes', () => {
  it('costs nothing for a stop on the straight line', () => {
    expect(detourMinutes(ORIGIN, venue, between(ORIGIN, venue, 0.3))).toBe(0);
    expect(detourMinutes(ORIGIN, venue, ORIGIN)).toBe(0);
  });

  it('grows with distance from the line', () => {
    const near = {
      lat: between(ORIGIN, venue, 0.5).lat + 0.002,
      lng: between(ORIGIN, venue, 0.5).lng,
    };
    const far = { lat: near.lat + 0.006, lng: near.lng };
    expect(detourMinutes(ORIGIN, venue, near)).toBeGreaterThan(0);
    expect(detourMinutes(ORIGIN, venue, far)).toBeGreaterThan(
      detourMinutes(ORIGIN, venue, near),
    );
  });
});

describe('bestInsertion', () => {
  const first = between(ORIGIN, venue, 0.25);
  const second = between(ORIGIN, venue, 0.75);

  it('puts a stop between the two planned stops it sits between', () => {
    expect(
      bestInsertion(
        ORIGIN,
        venue,
        [first, second],
        between(ORIGIN, venue, 0.5),
      ),
    ).toEqual({
      position: 1,
      addedMinutes: 0,
    });
  });

  it('puts a stop near the start first and one near the venue last', () => {
    expect(
      bestInsertion(ORIGIN, venue, [first, second], between(ORIGIN, venue, 0.1))
        .position,
    ).toBe(0);
    expect(
      bestInsertion(ORIGIN, venue, [first, second], between(ORIGIN, venue, 0.9))
        .position,
    ).toBe(2);
  });

  it('works on an empty plan and matches detourMinutes', () => {
    const stop = { lat: 33.96, lng: -118.34 };
    expect(bestInsertion(ORIGIN, venue, [], stop)).toEqual({
      position: 0,
      addedMinutes: detourMinutes(ORIGIN, venue, stop),
    });
  });
});

describe('leaveBy', () => {
  const startsAt = new Date('2028-07-22T18:00:00-07:00');

  it('leaves the walk plus 30 minutes before the start with no stops', () => {
    const leave = leaveBy({
      origin: ORIGIN,
      stops: [],
      destination: venue,
      startsAt,
    });
    const minutes =
      planConfig.arriveEarlyMinutes + walkingMinutes(ORIGIN, venue);
    expect(leave.getTime()).toBe(startsAt.getTime() - minutes * 60_000);
  });

  it('adds the route and a dwell for each stop', () => {
    const stops = [between(ORIGIN, venue, 0.25), between(ORIGIN, venue, 0.75)];
    const leave = leaveBy({
      origin: ORIGIN,
      stops,
      destination: venue,
      startsAt,
    });
    const minutes =
      planConfig.arriveEarlyMinutes +
      routeMinutes(ORIGIN, stops, venue) +
      2 * planConfig.dwellMinutes;
    expect(leave.getTime()).toBe(startsAt.getTime() - minutes * 60_000);
    expect(routeMinutes(ORIGIN, stops, venue)).toBe(
      walkingMinutes(ORIGIN, venue),
    );
  });
});
