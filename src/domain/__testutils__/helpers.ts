import type { LA28Event, LatLng, Shop, Venue, WeeklyHours } from '../types';

export const SOFI: Venue = {
  id: 'sofi-stadium',
  name: 'SoFi Stadium',
  location: { lat: 33.9535, lng: -118.3392 },
};
/** Approximately Downtown Inglewood station, about 1.6 km from SoFi. */
export const ORIGIN: LatLng = { lat: 33.9617, lng: -118.3532 };

export const EVENT: LA28Event = {
  id: 'fixture-event',
  name: { en: 'Fixture event' },
  venueId: SOFI.id,
  startsAt: '2028-07-22T18:00:00-07:00',
  isDemo: true,
};

/** Saturday noon in Los Angeles, six hours before the event. */
export const NOON = new Date('2028-07-22T12:00:00-07:00');

export function everyDay(open: number, close: number): WeeklyHours {
  const day = [{ open, close }];
  return { 0: day, 1: day, 2: day, 3: day, 4: day, 5: day, 6: day };
}

/** A point `fraction` of the way from a to b. */
export function between(a: LatLng, b: LatLng, fraction: number): LatLng {
  return {
    lat: a.lat + (b.lat - a.lat) * fraction,
    lng: a.lng + (b.lng - a.lng) * fraction,
  };
}

export function fixtureShop(overrides: Partial<Shop> & { id: string }): Shop {
  return {
    name: `Fixture ${overrides.id}`,
    neighborhood: 'Inglewood',
    address: '1 Fixture Way',
    location: between(ORIGIN, SOFI.location, 0.5),
    category: 'records',
    interests: ['records'],
    tags: [],
    priceLevel: null,
    hours: everyDay(540, 1260),
    ownersPick: null,
    languagesSpoken: [],
    website: null,
    photo: null,
    communityBoost: 0,
    source: { osmId: `node/${overrides.id}`, retrievedOn: '2026-11-26' },
    reviewed: null,
    ...overrides,
  };
}
