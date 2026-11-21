// P0 defines the route tree. P5 and P8 extend it in their prompts.
import { Stack } from 'expo-router';
import en from '@/i18n/locales/en.json';

export const unstable_settings = { initialRouteName: '(onboarding)' };

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="shop/[id]" options={{ title: en.placeholderRoutes.shop }} />
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="dev/ui" options={{ title: en.placeholderRoutes.gallery }} />
      </Stack.Protected>
    </Stack>
  );
}
