// P0 defines the route tree. P5 and P8 extend it in their prompts.
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { fontAssets } from '@/design/fonts';
import { useTranslation } from 'react-i18next';
import '@/i18n';
import { selectOnboardingComplete, useAppStore } from '@/state/store';

export const unstable_settings = { anchor: '(onboarding)' };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const { t } = useTranslation();
  // Onboarding and the main app are never both in the history, so Back can't return to onboarding.
  const onboarded = useAppStore(selectOnboardingComplete);
  // Render nothing until fonts load so text never flashes in the system face. On error, carry on with it.
  if (!fontsLoaded && !fontError) return null;

  return (
    <Stack>
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="shop/[id]"
          options={{ title: t('placeholderRoutes.shop') }}
        />
      </Stack.Protected>
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen
          name="dev/ui"
          options={{ title: t('placeholderRoutes.gallery') }}
        />
      </Stack.Protected>
    </Stack>
  );
}
