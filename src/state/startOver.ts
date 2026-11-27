import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { deviceLocale, setLocale } from '../i18n';
import { resetDemoSession } from '../location/session';
import { useAppStore } from './store';

/**
 * Back to first launch: every choice cleared, the demo clock and walk at their start, the phone's
 * language, and the welcome screen. The route changes too, because clearing onboarding only hides
 * the tabs and leaves the router on a screen that no longer exists.
 */
export function useStartOver(): () => void {
  const router = useRouter();
  return useCallback(() => {
    useAppStore.getState().reset();
    resetDemoSession();
    setLocale(deviceLocale());
    router.replace('/(onboarding)/welcome');
  }, [router]);
}
