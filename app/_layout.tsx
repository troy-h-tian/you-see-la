// P0 defines the route tree. P5 and P8 extend it in their prompts.
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { fontAssets } from '@/design/fonts';
import en from '@/i18n/locales/en.json';

export const unstable_settings = { anchor: '(onboarding)' };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  // Render nothing until fonts load so text never flashes in the system face. On error, carry on with it.
  if (!fontsLoaded && !fontError) return null;

  return (
    <Stack>
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="shop/[id]"
        options={{ title: en.placeholderRoutes.shop }}
      />
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen
          name="dev/ui"
          options={{ title: en.placeholderRoutes.gallery }}
        />
      </Stack.Protected>
    </Stack>
  );
}
