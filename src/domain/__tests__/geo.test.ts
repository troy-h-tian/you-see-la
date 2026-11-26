import { distanceMeters, walkingConfig, walkingMinutes } from '../geo';
import { SOFI } from '../__testutils__/helpers';

/** Approximate coordinates of Leimert Park Plaza (Degnan Blvd at 43rd Pl). */
const LEIMERT_PARK_PLAZA = { lat: 34.0096, lng: -118.3317 };

/** Equirectangular approximation, accurate to well under 1% at a few kilometers. */
function flatEarthMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6_371_008.8;
}

describe('distanceMeters', () => {
  it('measures Leimert Park Plaza to SoFi Stadium within 1%', () => {
    const measured = distanceMeters(LEIMERT_PARK_PLAZA, SOFI.location);
    const expected = flatEarthMeters(LEIMERT_PARK_PLAZA, SOFI.location);
    expect(Math.abs(measured - expected) / expected).toBeLessThan(0.01);
    expect(measured).toBeGreaterThan(6_000);
    expect(measured).toBeLessThan(6_600);
  });

  it('is zero for the same point and symmetric', () => {
    expect(distanceMeters(SOFI.location, SOFI.location)).toBe(0);
    expect(distanceMeters(LEIMERT_PARK_PLAZA, SOFI.location)).toBeCloseTo(
      distanceMeters(SOFI.location, LEIMERT_PARK_PLAZA),
      6,
    );
  });

  it('matches one degree of latitude', () => {
    expect(
      distanceMeters({ lat: 34, lng: -118 }, { lat: 35, lng: -118 }),
    ).toBeCloseTo(111_195, -2);
  });
});

describe('walkingMinutes', () => {
  it('applies the street factor and pace, rounding up', () => {
    const meters = distanceMeters(LEIMERT_PARK_PLAZA, SOFI.location);
    expect(walkingMinutes(LEIMERT_PARK_PLAZA, SOFI.location)).toBe(
      Math.ceil(
        (meters * walkingConfig.streetFactor) / walkingConfig.metersPerMinute,
      ),
    );
    expect(walkingMinutes(SOFI.location, SOFI.location)).toBe(0);
    expect(
      walkingMinutes({ lat: 34, lng: -118 }, { lat: 34.0001, lng: -118 }),
    ).toBe(1);
  });
});
