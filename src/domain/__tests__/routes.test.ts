import { leaveBy, planConfig, routeMinutes } from '../detour';
import { walkingMinutesExact } from '../geo';
import { createRouteIndex } from '../routes';

const a = { lat: 33.9887, lng: -118.3309 };
const b = { lat: 33.9746, lng: -118.3339 };
const c = { lat: 33.9535, lng: -118.3392 };
const bend = { lat: 33.981, lng: -118.3335 };
const index = createRouteIndex([
  { from: a, to: b, minutes: 25, path: [a, bend, b] },
]);

describe('createRouteIndex', () => {
  it('uses the route in either direction', () => {
    expect(index.minutes(a, b)).toBe(25);
    expect(index.minutes(b, a)).toBe(25);
    expect(index.path(a, b)).toEqual([a, bend, b]);
    expect(index.path(b, a)).toEqual([b, bend, a]);
  });

  it('matches points to five decimals', () => {
    expect(index.minutes({ lat: 33.988701, lng: -118.330899 }, b)).toBe(25);
  });

  it('falls back to the straight-line estimate for a pair it lacks', () => {
    expect(index.minutes(b, c)).toBe(walkingMinutesExact(b, c));
    expect(index.path(b, c)).toBeNull();
  });
});

describe('plan timing with routes', () => {
  it('adds real walking times where there are routes and estimates elsewhere', () => {
    expect(routeMinutes(a, [b], c, index.minutes)).toBe(
      Math.ceil(25 + walkingMinutesExact(b, c) - 0.01),
    );
    expect(routeMinutes(a, [b], c)).toBe(
      Math.ceil(walkingMinutesExact(a, b) + walkingMinutesExact(b, c) - 0.01),
    );
  });

  it('moves leave-by to match', () => {
    const startsAt = new Date('2028-07-22T18:00:00-07:00');
    const withRoutes = leaveBy({
      origin: a,
      stops: [b],
      destination: c,
      startsAt,
      walk: index.minutes,
    });
    const minutes =
      (startsAt.getTime() - withRoutes.getTime()) / 60_000 -
      planConfig.arriveEarlyMinutes -
      planConfig.dwellMinutes;
    expect(minutes).toBe(routeMinutes(a, [b], c, index.minutes));
  });
});
