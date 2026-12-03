import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';
import { LogBox, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { isDemoBuild } from '@/features/demo/flag';
import { GALLERY_TITLE } from '@/design/Gallery';
import { fontAssets } from '@/design/fonts';
import { color } from '@/design/tokens';
import { useTranslation } from 'react-i18next';
import { useAnalytics } from '@/analytics/useAnalytics';
import '@/i18n';
import { selectOnboardingComplete, useAppStore } from '@/state/store';

export { ErrorScreen as ErrorBoundary } from '@/analytics/ErrorBoundary';

void SplashScreen.preventAutoHideAsync().catch(() => {});
if (isDemoBuild) LogBox.ignoreAllLogs();

export const unstable_settings = { anchor: '(onboarding)' };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const { t } = useTranslation();
  // Onboarding and the main app are never both in the history, so Back can't return to onboarding.
  const onboarded = useAppStore(selectOnboardingComplete);
  useAnalytics();
  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hide();
  }, [fontsLoaded, fontError]);
  // Render nothing until fonts load so text never flashes in the system face. On error, carry on with it.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <Stack>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(home)" options={{ headerShown: false }} />
          <Stack.Screen name="shop/[id]" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Screen
          name="privacy"
          options={{
            title: '',
            headerBackTitle: t('common.back'),
            headerTintColor: color.text,
            headerStyle: { backgroundColor: color.bg },
            headerShadowVisible: false,
          }}
        />
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/ui" options={{ title: GALLERY_TITLE }} />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
