// P6 fills the main tab routes.
import { Tabs } from 'expo-router';
import en from '@/i18n/locales/en.json';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: en.placeholderRoutes.myDay }} />
      <Tabs.Screen name="map" options={{ title: en.placeholderRoutes.map }} />
      <Tabs.Screen name="you" options={{ title: en.placeholderRoutes.you }} />
    </Tabs>
  );
}
