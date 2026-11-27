// Turns changes in the app's state into events, so the screens that add or remove stops, show
// alerts or finish onboarding need no counting code of their own.
import type { AppState } from '@/state/store';
import type { AppEvent } from './events';

interface Store {
  subscribe(
    listener: (state: AppState, previous: AppState) => void,
  ): () => void;
}

const stopIds = (state: AppState) =>
  new Set(state.plan?.stops.map((stop) => stop.shopId) ?? []);

/** Events for one state change. Starting a new plan or starting over removes nothing by hand. */
export function eventsForChange(
  state: AppState,
  previous: AppState,
): AppEvent[] {
  const events: AppEvent[] = [];
  if (state.onboardingComplete && !previous.onboardingComplete)
    events.push({ name: 'onboarding_complete' });
  if (
    state.plan &&
    previous.plan &&
    state.plan.eventId === previous.plan.eventId &&
    state.plan.stops !== previous.plan.stops
  ) {
    const now = stopIds(state);
    const before = stopIds(previous);
    for (const shopId of now)
      if (!before.has(shopId)) events.push({ name: 'stop_added', shopId });
    for (const shopId of before)
      if (!now.has(shopId)) events.push({ name: 'stop_removed', shopId });
  }
  if (state.alertsShown !== previous.alertsShown) {
    const before = new Set(previous.alertsShown);
    for (const shopId of state.alertsShown)
      if (!before.has(shopId)) events.push({ name: 'alert_shown', shopId });
  }
  return events;
}

export function watchStore(
  store: Store,
  send: (event: AppEvent) => unknown,
): () => void {
  return store.subscribe((state, previous) => {
    for (const event of eventsForChange(state, previous)) send(event);
  });
}
