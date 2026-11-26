import { alertConfig, shouldAlert, type AlertState } from '../alerts';
import { everyDay, fixtureShop, NOON } from '../__testutils__/helpers';

const here = { lat: 33.96, lng: -118.345 };
const nearby = { lat: here.lat + 0.0005, lng: here.lng }; // about 56 m
const state = (overrides: Partial<AlertState> = {}): AlertState => ({
  interests: ['records'],
  plannedShopIds: [],
  alertsShown: [],
  lastAlertAt: null,
  ...overrides,
});

describe('shouldAlert', () => {
  const shop = fixtureShop({ id: 'nearby', location: nearby });

  it('fires for a matching shop within 120 m', () => {
    expect(shouldAlert(here, NOON, [shop], state())?.id).toBe('nearby');
  });

  it('fires once per shop', () => {
    expect(
      shouldAlert(here, NOON, [shop], state({ alertsShown: ['nearby'] })),
    ).toBeNull();
  });

  it('waits 10 minutes after the last alert', () => {
    const other = fixtureShop({ id: 'other', location: nearby });
    const at = (minutesAgo: number) =>
      new Date(NOON.getTime() - minutesAgo * 60_000).toISOString();
    expect(
      shouldAlert(
        here,
        NOON,
        [other],
        state({ lastAlertAt: at(alertConfig.minGapMinutes - 1) }),
      ),
    ).toBeNull();
    expect(
      shouldAlert(
        here,
        NOON,
        [other],
        state({ lastAlertAt: at(alertConfig.minGapMinutes) }),
      )?.id,
    ).toBe('other');
  });

  it('never fires for a shop known to be closed, but does for unknown hours', () => {
    expect(
      shouldAlert(
        here,
        NOON,
        [
          fixtureShop({
            id: 'closed',
            location: nearby,
            hours: everyDay(0, 60),
          }),
        ],
        state(),
      ),
    ).toBeNull();
    expect(
      shouldAlert(
        here,
        NOON,
        [fixtureShop({ id: 'unknown', location: nearby, hours: null })],
        state(),
      )?.id,
    ).toBe('unknown');
  });

  it('skips planned shops, non-matching shops and shops too far away', () => {
    expect(
      shouldAlert(here, NOON, [shop], state({ plannedShopIds: ['nearby'] })),
    ).toBeNull();
    expect(
      shouldAlert(
        here,
        NOON,
        [
          fixtureShop({
            id: 'coffee',
            location: nearby,
            interests: ['coffee'],
          }),
        ],
        state(),
      ),
    ).toBeNull();
    const far = fixtureShop({
      id: 'far',
      location: { lat: here.lat + 0.002, lng: here.lng },
    });
    expect(shouldAlert(here, NOON, [far], state())).toBeNull();
  });

  it('picks the nearest qualifying shop, then the lower id', () => {
    const closer = fixtureShop({
      id: 'z-closer',
      location: { lat: here.lat + 0.0002, lng: here.lng },
    });
    expect(shouldAlert(here, NOON, [shop, closer], state())?.id).toBe(
      'z-closer',
    );
    const twin = fixtureShop({ id: 'a-twin', location: nearby });
    expect(shouldAlert(here, NOON, [shop, twin], state())?.id).toBe('a-twin');
  });
});
