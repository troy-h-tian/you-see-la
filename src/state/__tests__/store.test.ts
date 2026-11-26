import { between, ORIGIN, SOFI } from '../../domain/__testutils__/helpers';
import {
  selectAlertsShownCount,
  selectInterests,
  selectPlannedShopIds,
  useAppStore,
} from '../store';

const store = () => useAppStore.getState();
const at = (fraction: number) => between(ORIGIN, SOFI.location, fraction);
const add = (shopId: string, fraction: number) =>
  store().addStop(
    { shopId, location: at(fraction), addedAt: '2028-07-22T12:00:00-07:00' },
    SOFI.location,
  );

beforeEach(() => store().reset());

describe('app store', () => {
  it('toggles interests and events', () => {
    store().toggleInterest('records');
    store().toggleInterest('vintage');
    store().toggleInterest('records');
    expect(selectInterests(store())).toEqual(['vintage']);
    store().setInterests(['coffee', 'coffee', 'books']);
    expect(store().interests).toEqual(['coffee', 'books']);
    store().toggleEvent('event-1');
    expect(store().eventIds).toEqual(['event-1']);
    store().toggleEvent('event-1');
    expect(store().eventIds).toEqual([]);
  });

  it('ignores stops until a plan exists', () => {
    add('a', 0.5);
    expect(store().plan).toBeNull();
  });

  it('adds stops at the position that adds the least walking', () => {
    store().startPlan('event-1', ORIGIN);
    add('late', 0.8);
    add('early', 0.2);
    add('middle', 0.5);
    expect(selectPlannedShopIds(store())).toEqual(['early', 'middle', 'late']);
    expect(store().plan?.stops[0]).toEqual({
      shopId: 'early',
      eventId: 'event-1',
      addedAt: '2028-07-22T12:00:00-07:00',
    });
  });

  it('does not add the same shop twice', () => {
    store().startPlan('event-1', ORIGIN);
    add('a', 0.5);
    add('a', 0.5);
    expect(selectPlannedShopIds(store())).toEqual(['a']);
  });

  it('removes and reorders stops', () => {
    store().startPlan('event-1', ORIGIN);
    add('a', 0.2);
    add('b', 0.5);
    add('c', 0.8);
    store().moveStop(2, 0);
    expect(selectPlannedShopIds(store())).toEqual(['c', 'a', 'b']);
    store().moveStop(0, 5);
    store().moveStop(1, 1);
    expect(selectPlannedShopIds(store())).toEqual(['c', 'a', 'b']);
    store().removeStop('a');
    expect(selectPlannedShopIds(store())).toEqual(['c', 'b']);
    expect(store().stopLocations.a).toBeUndefined();
  });

  it('records alerts once per shop', () => {
    store().recordAlert('a', '2028-07-22T12:00:00Z');
    store().recordAlert('a', '2028-07-22T12:30:00Z');
    expect(store().alertsShown).toEqual(['a']);
    expect(selectAlertsShownCount(store())).toBe(1);
    expect(store().lastAlertAt).toBe('2028-07-22T12:30:00Z');
  });

  it('reset clears everything', () => {
    store().setLocale('es');
    store().toggleInterest('records');
    store().toggleEvent('event-1');
    store().startPlan('event-1', ORIGIN);
    add('a', 0.5);
    store().recordAlert('a', '2028-07-22T12:00:00Z');
    store().completeOnboarding();
    store().reset();
    expect(store()).toMatchObject({
      locale: 'en',
      interests: [],
      eventIds: [],
      plan: null,
      stopLocations: {},
      alertsShown: [],
      lastAlertAt: null,
      onboardingComplete: false,
    });
  });
});
