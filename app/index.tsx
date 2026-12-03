// First launch goes to onboarding; once it's finished, the app opens on the map.
import { Redirect } from 'expo-router';
import { selectOnboardingComplete, useAppStore } from '@/state/store';

export default function EntryRoute() {
  const done = useAppStore(selectOnboardingComplete);
  return <Redirect href={done ? '/(home)' : '/(onboarding)/welcome'} />;
}
