// P5 owns the onboarding entry decision.
import { Redirect } from 'expo-router';

export default function EntryRoute() {
  return <Redirect href="/(onboarding)/welcome" />;
}
