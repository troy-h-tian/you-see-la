import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { demoEnabled, isDemoBuild } from '@/features/demo/flag';
import { DemoVisitorButton } from '@/features/demo/DemoVisitorButton';
import { LOCALES } from '@/i18n/config';
import { setLocale } from '@/i18n';
import { startDemoWalk } from '@/location/session';
import { selectLocale, useAppStore } from '@/state/store';
import type { LocaleCode } from '@/domain/types';

export function WelcomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore(selectLocale);
  // Each language is named in itself, so a visitor can find theirs whatever the screen is showing.
  const names: Record<LocaleCode, string> = {
    en: t('welcome.languageEn'),
    es: t('welcome.languageEs'),
  };

  return (
    <Screen
      footer={
        <>
          <Button
            label={t('welcome.start')}
            onPress={() => {
              if (isDemoBuild) {
                startDemoWalk();
                router.push('/(onboarding)/nearby');
              } else {
                router.push('/(onboarding)/location');
              }
            }}
          />
          {demoEnabled ? <DemoVisitorButton /> : null}
        </>
      }
    >
      <View style={styles.intro}>
        <Text variant="display">{t('welcome.title')}</Text>
        <Text variant="body" color="textMuted">
          {t('welcome.body')}
        </Text>
      </View>
      <View style={styles.group}>
        <Text variant="heading">{t('welcome.chooseLanguage')}</Text>
        <View style={styles.chips}>
          {LOCALES.map((code) => (
            <Chip
              key={code}
              label={names[code]}
              selected={locale === code}
              onToggle={() => setLocale(code)}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm, paddingTop: space.xxl },
  group: { gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
