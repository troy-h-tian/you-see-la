import { walkingMinutesExact } from '@/domain/geo';
import { loadRouteIndex, routesFileSchema } from '../routes';
import { buildTimeline } from '../timeline';
import routesJson from '@/data/routes.json';

const start = { lat: 33.9887, lng: -118.3309 };
const venue = {
  id: 'sofi-stadium',
  name: 'SoFi Stadium',
  location: { lat: 33.9535, lng: -118.3392 },
};
const event = {
  id: 'fixture-demo-afternoon',
  name: { en: 'Fixture demo event, afternoon' },
  venueId: 'sofi-stadium',
  startsAt: '2028-07-22T18:00:00-07:00',
  isDemo: true,
};

describe('routes.json', () => {
  it('is valid', () => {
    expect(routesFileSchema.safeParse(routesJson).success).toBe(true);
  });
});

describe('loadRouteIndex', () => {
  const file = {
    source: 'Fixture routing',
    generatedOn: '2026-11-27',
    routes: [
      {
        from: [start.lat, start.lng],
        to: [venue.location.lat, venue.location.lng],
        seconds: 3000,
        meters: 4100,
        path: [
          [start.lat, start.lng],
          [33.97, -118.335],
          [venue.location.lat, venue.location.lng],
        ],
      },
    ],
  };

  it('turns seconds into minutes and keeps the path', () => {
    const index = loadRouteIndex(file);
    expect(index.minutes(start, venue.location)).toBe(50);
    expect(index.path(start, venue.location)).toHaveLength(3);
  });

  it('falls back to the estimate for a pair missing from the file', () => {
    const elsewhere = { lat: 34.0039, lng: -118.3317 };
    expect(loadRouteIndex(file).minutes(elsewhere, venue.location)).toBe(
      walkingMinutesExact(elsewhere, venue.location),
    );
  });

  it('ignores a file that is not valid, rather than crash', () => {
    const index = loadRouteIndex({ routes: [{ from: [1] }] });
    expect(index.path(start, venue.location)).toBeNull();
  });

  it('feeds the My Day timeline', () => {
    const now = new Date('2028-07-22T12:00:00-07:00');
    const arrive = (walk?: (a: typeof start, b: typeof start) => number) =>
      buildTimeline({ now, origin: start, stops: [], venue, event, walk }).find(
        (entry) => entry.kind === 'leave',
      )!.at;
    const withRoute = arrive(loadRouteIndex(file).minutes);
    const estimate = arrive();
    expect(estimate.getTime() - withRoute.getTime()).toBe(
      (50 - Math.ceil(walkingMinutesExact(start, venue.location) - 0.01)) *
        60_000,
    );
  });
});
