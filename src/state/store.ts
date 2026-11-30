// App state for the POC. Nothing is persisted: the demo starts fresh every launch so each run
// shows onboarding, and there's no account or backend to sync with until the MVP.
import { create } from 'zustand';
import { bestInsertion } from '../domain/detour';
import type {
  DayPlan,
  InterestId,
  LatLng,
  LocaleCode,
  PlannedStop,
} from '../domain/types';

export interface AppState {
  locale: LocaleCode;
  interests: InterestId[];
  eventIds: string[];
  plan: DayPlan | null;
  /** Where each planned shop is, so new stops can go at the best position. */
  stopLocations: Record<string, LatLng>;
  alertsShown: string[];
  lastAlertAt: string | null;
  onboardingComplete: boolean;

  setLocale(locale: LocaleCode): void;
  toggleInterest(id: InterestId): void;
  setInterests(ids: readonly InterestId[]): void;
  toggleEvent(id: string): void;
  setTickets(ids: readonly string[], origin: LatLng): void;
  /** Starts or replaces the plan for an event, keeping no stops. */
  startPlan(eventId: string, origin: LatLng): void;
  /** Adds a stop where it adds the least walking. Does nothing without a plan or if already planned. */
  addStop(
    stop: { shopId: string; location: LatLng; addedAt: string },
    destination: LatLng,
  ): void;
  removeStop(shopId: string): void;
  moveStop(from: number, to: number): void;
  recordAlert(shopId: string, at: string): void;
  clearAlertHistory(): void;
  completeOnboarding(): void;
  reset(): void;
}

type Data = Omit<
  AppState,
  {
    [K in keyof AppState]: AppState[K] extends (...args: never[]) => unknown
      ? K
      : never;
  }[keyof AppState]
>;

const initialState: Data = {
  locale: 'en',
  interests: [],
  eventIds: [],
  plan: null,
  stopLocations: {},
  alertsShown: [],
  lastAlertAt: null,
  onboardingComplete: false,
};

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((value) => value !== item)
    : [...list, item];
}

export const useAppStore = create<AppState>()((set) => ({
  ...initialState,
  setLocale: (locale) => set({ locale }),
  toggleInterest: (id) =>
    set((state) => ({ interests: toggle(state.interests, id) })),
  setInterests: (ids) => set({ interests: [...new Set(ids)] }),
  toggleEvent: (id) =>
    set((state) => ({ eventIds: toggle(state.eventIds, id) })),
  setTickets: (ids, origin) =>
    set((state) => {
      const eventIds = [...new Set(ids)];
      if (state.plan && eventIds.includes(state.plan.eventId))
        return { eventIds };
      const eventId = eventIds[0];
      return {
        eventIds,
        plan: eventId
          ? { eventId, origin: state.plan?.origin ?? origin, stops: [] }
          : null,
        stopLocations: {},
      };
    }),
  startPlan: (eventId, origin) =>
    set({ plan: { eventId, origin, stops: [] }, stopLocations: {} }),
  addStop: (stop, destination) =>
    set((state) => {
      const plan = state.plan;
      if (!plan || plan.stops.some((planned) => planned.shopId === stop.shopId))
        return {};
      const locations = plan.stops.flatMap((planned) => {
        const location = state.stopLocations[planned.shopId];
        return location ? [location] : [];
      });
      const { position } = bestInsertion(
        plan.origin,
        destination,
        locations,
        stop.location,
      );
      const planned: PlannedStop = {
        shopId: stop.shopId,
        eventId: plan.eventId,
        addedAt: stop.addedAt,
      };
      const stops = [
        ...plan.stops.slice(0, position),
        planned,
        ...plan.stops.slice(position),
      ];
      return {
        plan: { ...plan, stops },
        stopLocations: { ...state.stopLocations, [stop.shopId]: stop.location },
      };
    }),
  removeStop: (shopId) =>
    set((state) => {
      if (!state.plan) return {};
      const { [shopId]: _removed, ...stopLocations } = state.stopLocations;
      return {
        plan: {
          ...state.plan,
          stops: state.plan.stops.filter((stop) => stop.shopId !== shopId),
        },
        stopLocations,
      };
    }),
  moveStop: (from, to) =>
    set((state) => {
      const plan = state.plan;
      if (!plan || from === to) return {};
      const moving = plan.stops[from];
      if (!moving || to < 0 || to >= plan.stops.length) return {};
      const stops = plan.stops.filter((_, index) => index !== from);
      stops.splice(to, 0, moving);
      return { plan: { ...plan, stops } };
    }),
  recordAlert: (shopId, at) =>
    set((state) => ({
      alertsShown: [...new Set([...state.alertsShown, shopId])],
      lastAlertAt: at,
    })),
  clearAlertHistory: () => set({ alertsShown: [], lastAlertAt: null }),
  completeOnboarding: () => set({ onboardingComplete: true }),
  reset: () => set(initialState),
}));

export const selectLocale = (state: AppState) => state.locale;
export const selectInterests = (state: AppState) => state.interests;
export const selectEventIds = (state: AppState) => state.eventIds;
export const selectPlan = (state: AppState) => state.plan;
/** Returns a new array each call, so read it with zustand's useShallow. */
export const selectPlannedShopIds = (state: AppState) =>
  state.plan?.stops.map((stop) => stop.shopId) ?? [];
export const selectOnboardingComplete = (state: AppState) =>
  state.onboardingComplete;
export const selectAlertsShownCount = (state: AppState) =>
  state.alertsShown.length;
