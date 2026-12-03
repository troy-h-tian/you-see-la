import { useRouter } from 'expo-router';
import { Image, Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Chip, Icon, Screen, Text } from '@/design/components';
import { borderWidth, color, radius, size, space } from '@/design/tokens';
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
                router.push('/(onboarding)/tickets');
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
        <Text variant="label" color="surface">
          {t('welcome.guide')}
        </Text>
        <Text variant="display" color="surface">
          {t('welcome.title')}
        </Text>
        <Text variant="body" color="surface">
          {t('welcome.body')}
        </Text>
        <View style={styles.line}>
          <Icon name="map" size="sm" color="surface" />
          <View style={styles.lineLabel}>
            <Text variant="label" color="surface">
              {t('welcome.corridor')}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.place}>
        <View style={styles.photo}>
          <Image
            source={require('../../../assets/guide/leimert-plaza.jpg')}
            accessibilityLabel={t('welcome.photoPlace')}
            accessibilityRole="image"
            style={styles.image}
          />
        </View>
        <View style={styles.caption}>
          <Text variant="label">{t('welcome.photoPlace')}</Text>
          <Button
            variant="quiet"
            label={t('welcome.photoCredit')}
            onPress={() => {
              void Linking.openURL(
                'https://commons.wikimedia.org/wiki/File:Leimert_Plaza_Park_2026_March_03.jpg',
              ).catch(() => {});
            }}
          />
        </View>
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
  intro: {
    gap: space.md,
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: color.text,
    padding: space.xl,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderTopWidth: borderWidth.hairline,
    borderColor: color.borderStrong,
    marginTop: space.sm,
    paddingTop: space.md,
  },
  lineLabel: { flex: 1 },
  place: { gap: space.xs },
  photo: {
    width: '100%',
    aspectRatio: size.editorialPhotoAspect,
    overflow: 'hidden',
    borderRadius: radius.md,
  },
  image: { width: '100%', height: '100%' },
  caption: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  group: { gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
