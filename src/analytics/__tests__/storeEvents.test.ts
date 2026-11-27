import { DEMO_ORIGIN } from '@/location/session';
import { useAppStore } from '@/state/store';
import type { AppEvent } from '../events';
import { watchStore } from '../storeEvents';

const venue = { lat: 33.9535, lng: -118.3392 };
const shop = (id: string) => ({
  shopId: id,
  location: { lat: 33.97, lng: -118.34 },
  addedAt: '2026-08-01T20:00:00.000Z',
});

let events: AppEvent[];
let stop: () => void;

beforeEach(() => {
  useAppStore.getState().reset();
  events = [];
  stop = watchStore(useAppStore, (event) => events.push(event));
});
afterEach(() => stop());

it('counts finishing onboarding once', () => {
  useAppStore.getState().completeOnboarding();
  useAppStore.getState().completeOnboarding();
  expect(events).toEqual([{ name: 'onboarding_complete' }]);
});

it('counts each stop added and removed, from any screen', () => {
  const store = useAppStore.getState();
  store.startPlan('fixture-event', DEMO_ORIGIN);
  store.addStop(shop('fixture-a'), venue);
  store.addStop(shop('fixture-a'), venue);
  store.addStop(shop('fixture-b'), venue);
  store.moveStop(0, 1);
  store.removeStop('fixture-a');
  expect(events).toEqual([
    { name: 'stop_added', shopId: 'fixture-a' },
    { name: 'stop_added', shopId: 'fixture-b' },
    { name: 'stop_removed', shopId: 'fixture-a' },
  ]);
});

it('counts each shop alerted', () => {
  const store = useAppStore.getState();
  store.recordAlert('fixture-a', '2026-08-01T20:00:00.000Z');
  store.recordAlert('fixture-a', '2026-08-01T20:10:00.000Z');
  store.recordAlert('fixture-b', '2026-08-01T20:20:00.000Z');
  expect(events).toEqual([
    { name: 'alert_shown', shopId: 'fixture-a' },
    { name: 'alert_shown', shopId: 'fixture-b' },
  ]);
});

it('does not count a new plan or starting over as removing stops', () => {
  const store = useAppStore.getState();
  store.startPlan('fixture-event', DEMO_ORIGIN);
  store.addStop(shop('fixture-a'), venue);
  events = [];
  store.startPlan('fixture-other-event', DEMO_ORIGIN);
  store.reset();
  expect(events).toEqual([]);
});
