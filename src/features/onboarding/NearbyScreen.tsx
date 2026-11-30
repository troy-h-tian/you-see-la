import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Screen, Text } from '@/design/components';
import { space } from '@/design/tokens';
import { useLoaded } from '@/data/hooks';
import { shopRepository, venueRepository } from '@/data/repository';
import { distanceMeters, walkingMinutes } from '@/domain/geo';
import { useCurrentLocation } from '@/location/session';
import { selectLocale, useAppStore } from '@/state/store';
import { BackButton } from './BackButton';

export function NearbyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore(selectLocale);
  const here = useCurrentLocation();
  const venues = useLoaded(() => venueRepository.getAll(), []);
  const shops = useLoaded(() => shopRepository.getAll(), []);

  const nearest =
    venues.status === 'ready'
      ? [...venues.data].sort(
          (a, b) =>
            distanceMeters(here, a.location) - distanceMeters(here, b.location),
        )[0]
      : undefined;
  const km = nearest
    ? new Intl.NumberFormat(locale, {
        maximumFractionDigits: 1,
        minimumFractionDigits: 1,
      }).format(distanceMeters(here, nearest.location) / 1000)
    : null;
  const shopCount = shops.status === 'ready' ? shops.data.length : null;

  return (
    <Screen
      footer={
        <Button
          label={t('common.continue')}
          onPress={() => router.push('/(onboarding)/tickets')}
        />
      }
    >
      <BackButton />
      <View style={styles.intro}>
        <Text variant="title">{t('nearby.title')}</Text>
        <Text variant="body" color="textMuted">
          {t('nearby.body')}
        </Text>
      </View>
      {nearest && km ? (
        <Card>
          <Text variant="heading">
            {t('nearby.nearestVenue', {
              venue: nearest.name,
              distance: km,
            })}
          </Text>
          <Text variant="body" color="textMuted">
            {t('common.walkMinutes', {
              count: walkingMinutes(here, nearest.location),
            })}
          </Text>
        </Card>
      ) : null}
      {shopCount !== null ? (
        <Card>
          <Text variant="heading">
            {shopCount > 0
              ? t('nearby.shopCount', { count: shopCount })
              : t('nearby.noShops')}
          </Text>
        </Card>
      ) : null}
      <Text variant="body">{t('nearby.plan')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.sm },
});
