import { useEffect } from 'react';
import { useAppStore } from '@/state/store';
import { track } from './client';
import { watchStore } from './storeEvents';

/** Counts the launch, then the state changes the pilot measures. Mount it once, in the root layout. */
export function useAnalytics() {
  useEffect(() => {
    void track({ name: 'app_open' });
    return watchStore(useAppStore, track);
  }, []);
}
