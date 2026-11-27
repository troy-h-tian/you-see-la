// The plain-language version of docs/PRIVACY.md. Change both together.
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Divider, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';

const SECTIONS = [
  {
    title: 'privacy.locationTitle',
    body: ['privacy.locationBody', 'privacy.alertsBody'],
  },
  { title: 'privacy.checkinTitle', body: ['privacy.checkinBody'] },
  { title: 'privacy.countsTitle', body: ['privacy.countsBody'] },
  { title: 'privacy.keptTitle', body: ['privacy.keptBody'] },
  { title: 'privacy.neverTitle', body: ['privacy.neverBody'] },
  { title: 'privacy.servicesTitle', body: ['privacy.servicesBody'] },
] as const;

export function PrivacyScreen() {
  const { t } = useTranslation();
  return (
    <Screen edges={['bottom']}>
      <Text variant="title">{t('privacy.title')}</Text>
      {SECTIONS.map((section, index) => (
        <View key={section.title} style={styles.section}>
          {index > 0 ? <Divider /> : null}
          <Text variant="heading">{t(section.title)}</Text>
          {section.body.map((key) => (
            <Text key={key} variant="body">
              {t(key)}
            </Text>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
});
