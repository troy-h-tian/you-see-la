import { alertConfig, shouldAlert } from '@/domain/alerts';
import { distanceMeters } from '@/domain/geo';
import {
  NOON,
  ORIGIN,
  SOFI,
  between,
  everyDay,
  fixtureShop,
} from '@/domain/__testutils__/helpers';
import { STEP_METERS, demoScript, pickAlertShop, walkPath } from '../script';

const venue = SOFI.location;

describe('pickAlertShop', () => {
  it('takes the open shop with listed hours that adds the least walking', () => {
    const near = fixtureShop({
      id: 'b-near',
      location: between(ORIGIN, venue, 0.5),
    });
    const far = fixtureShop({
      id: 'a-far',
      location: { lat: ORIGIN.lat + 0.01, lng: ORIGIN.lng },
    });
    expect(pickAlertShop([far, near], ORIGIN, venue, NOON)?.id).toBe('b-near');
  });

  it('skips shops with unlisted hours and shops closed at the demo time', () => {
    const unknown = fixtureShop({ id: 'unknown', hours: null });
    const closed = fixtureShop({ id: 'closed', hours: everyDay(1080, 1260) });
    expect(pickAlertShop([unknown, closed], ORIGIN, venue, NOON)).toBeNull();
  });

  it('breaks ties by id, so the pick is the same every run', () => {
    const at = between(ORIGIN, venue, 0.5);
    const shops = [
      fixtureShop({ id: 'zz', location: at }),
      fixtureShop({ id: 'aa', location: at }),
    ];
    expect(pickAlertShop(shops, ORIGIN, venue, NOON)?.id).toBe('aa');
  });
});

describe('walkPath', () => {
  it('walks every leg in steps shorter than the alert radius', () => {
    const shop = { lat: ORIGIN.lat + 0.005, lng: ORIGIN.lng };
    const path = walkPath([ORIGIN, shop, venue]);
    expect(path[0]).toEqual({ position: ORIGIN, offsetSeconds: 0 });
    expect(path.at(-1)?.position).toEqual(venue);
    expect(path.some((point) => point.position === shop)).toBe(false);
    for (let index = 1; index < path.length; index += 1) {
      const step = distanceMeters(
        path[index - 1]!.position,
        path[index]!.position,
      );
      expect(step).toBeLessThanOrEqual(STEP_METERS);
      expect(path[index]!.offsetSeconds).toBeGreaterThanOrEqual(
        path[index - 1]!.offsetSeconds,
      );
    }
  });
});

describe('demoScript', () => {
  it('stops just out of range of the alert shop, and the next step alerts', () => {
    const shop = fixtureShop({
      id: 'records',
      location: between(ORIGIN, venue, 0.5),
    });
    const script = demoScript([shop], ORIGIN, venue, NOON);
    expect(script.alertShop?.id).toBe('records');
    const before = script.path[script.beforeAlertStep!]!.position;
    const next = script.path[script.beforeAlertStep! + 1]!.position;
    expect(distanceMeters(before, shop.location)).toBeGreaterThan(
      alertConfig.radiusMeters,
    );
    const state = {
      interests: shop.interests,
      plannedShopIds: [],
      alertsShown: [],
      lastAlertAt: null,
    };
    expect(shouldAlert(before, NOON, [shop], state)).toBeNull();
    expect(shouldAlert(next, NOON, [shop], state)?.id).toBe('records');
  });

  it('walks straight to the venue when no shop qualifies', () => {
    const script = demoScript([], ORIGIN, venue, NOON);
    expect(script.alertShop).toBeNull();
    expect(script.beforeAlertStep).toBeNull();
    expect(script.path.at(-1)?.position).toEqual(venue);
  });
});
