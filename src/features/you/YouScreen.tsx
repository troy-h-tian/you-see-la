import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Chip,
  Divider,
  ListRow,
  Screen,
  Text,
} from '@/design/components';
import { space } from '@/design/tokens';
import { useLoaded } from '@/data/hooks';
import {
  eventRepository,
  interestRepository,
  venueRepository,
} from '@/data/repository';
import type { LocaleCode } from '@/domain/types';
import { setLocale } from '@/i18n';
import { LOCALES } from '@/i18n/config';
import { formatTime, formatWeekday, localized } from '@/i18n/format';
import { interestIcon } from '@/features/my-day/icons';
import { useStartOver } from '@/state/startOver';
import {
  selectEventIds,
  selectInterests,
  selectLocale,
  useAppStore,
} from '@/state/store';

async function loadAll() {
  const [events, venues, interests] = await Promise.all([
    eventRepository.getAll(),
    venueRepository.getAll(),
    interestRepository.getAll(),
  ]);
  return { events, venues, interests };
}

export function YouScreen() {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const eventIds = useAppStore(selectEventIds);
  const chosen = useAppStore(selectInterests);
  const data = useLoaded(loadAll, []);
  const startOver = useStartOver();
  // Each language is named in itself, as on the welcome screen.
  const names: Record<LocaleCode, string> = {
    en: t('welcome.languageEn'),
    es: t('welcome.languageEs'),
  };
  const events =
    data.status === 'ready'
      ? data.data.events
          .filter((event) => eventIds.includes(event.id))
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      : [];
  const interests =
    data.status === 'ready'
      ? data.data.interests.filter((interest) => chosen.includes(interest.id))
      : [];

  const confirmStartOver = () =>
    Alert.alert(t('you.startOver'), t('you.startOverBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('you.startOver'), style: 'destructive', onPress: startOver },
    ]);

  return (
    <Screen edges={['top']}>
      <Text variant="title">{t('you.title')}</Text>

      <View style={styles.section}>
        <Text variant="heading">{t('you.language')}</Text>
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

      <View style={styles.section}>
        <Text variant="heading">{t('you.tickets')}</Text>
        {events.length === 0 ? (
          <Text variant="body" color="textMuted">
            {t('you.noTickets')}
          </Text>
        ) : (
          events.map((event) => {
            const startsAt = new Date(event.startsAt);
            const venue =
              data.status === 'ready'
                ? data.data.venues.find((item) => item.id === event.venueId)
                : undefined;
            return (
              <ListRow
                key={event.id}
                icon="calendar"
                title={localized(event.name, locale)}
                subtitle={t('tickets.eventAt', {
                  venue: venue?.name ?? '',
                  time: formatTime(startsAt, locale),
                })}
                detail={formatWeekday(startsAt, locale)}
              />
            );
          })
        )}
      </View>

      <View style={styles.section}>
        <Text variant="heading">{t('you.interests')}</Text>
        <Text variant="caption" color="textMuted">
          {t('you.interestCount', { count: interests.length })}
        </Text>
        <View style={styles.chips}>
          {interests.map((interest) => (
            <Chip
              key={interest.id}
              label={localized(interest.name, locale)}
              icon={interestIcon(interests, interest.id)}
            />
          ))}
        </View>
      </View>

      <Divider />

      <View style={styles.section}>
        <Text variant="heading">{t('you.about')}</Text>
        <Text variant="body">{t('you.aboutBody')}</Text>
        <Text variant="caption" color="textMuted">
          {t('common.dataCredit')}
        </Text>
        <ListRow
          icon="info"
          title={t('you.privacy')}
          subtitle={t('you.privacyHint')}
          onPress={() => router.push('/privacy')}
        />
      </View>

      <View style={styles.section}>
        <Text variant="body" color="textMuted">
          {t('you.startOverBody')}
        </Text>
        <Button
          variant="secondary"
          icon="rotate-ccw"
          label={t('you.startOver')}
          onPress={confirmStartOver}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
