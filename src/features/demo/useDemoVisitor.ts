import { useRouter } from 'expo-router';
import { setLocale } from '@/i18n';
import {
  appClock,
  DEMO_ORIGIN,
  resetDemoSession,
  setPlanningDate,
} from '@/location/session';
import { useAppStore } from '@/state/store';
import { useDemoScript } from './useDemoScript';

/**
 * Skips onboarding as the demo visitor: one ticket, interests that make the walk alert, and one
 * stop already planned, in the language on screen now. Null until the data has loaded.
 */
export function useDemoVisitor(): (() => void) | null {
  const router = useRouter();
  const script = useDemoScript();
  if (!script) return null;
  const { event, venue, interests, stop } = script.visitor;
  return () => {
    const { locale } = useAppStore.getState();
    useAppStore.getState().reset();
    resetDemoSession();
    setPlanningDate(event.startsAt);
    setLocale(locale);
    const state = useAppStore.getState();
    state.toggleEvent(event.id);
    state.setInterests(interests);
    state.startPlan(event.id, DEMO_ORIGIN);
    if (stop)
      state.addStop(
        {
          shopId: stop.id,
          location: stop.location,
          addedAt: appClock.now().toISOString(),
        },
        venue.location,
      );
    state.completeOnboarding();
    router.replace('/(home)');
  };
}
