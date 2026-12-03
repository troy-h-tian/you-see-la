import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  ListRow,
  PhotoOrPlaceholder,
  Screen,
  Text,
} from '@/design/components';
import { space } from '@/design/tokens';
import { useLoaded } from '@/data/hooks';
import {
  eventRepository,
  interestRepository,
  shopRepository,
  venueRepository,
} from '@/data/repository';
import type { Shop } from '@/domain/types';
import { formatLanguages, localized } from '@/i18n/format';
import { appClock, useNow } from '@/location/session';
import {
  selectInterests,
  selectLocale,
  selectPlan,
  useAppStore,
} from '@/state/store';
import { interestIcon } from '../my-day/icons';
import { ReasonLine } from '../my-day/ReasonLine';
import { reasonLabels, reasonsFor } from '../my-day/reasons';
import { CheckinButton } from './CheckinButton';
import { directionsUrl } from './directions';
import { HoursBlock } from './HoursBlock';
import { useShopImage } from './useShopImage';

async function load(id: string) {
  const [shop, interests, events, venues] = await Promise.all([
    shopRepository.getById(id),
    interestRepository.getAll(),
    eventRepository.getAll(),
    venueRepository.getAll(),
  ]);
  return { shop, interests, events, venues };
}

export function ShopScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const loaded = useLoaded(() => load(id ?? ''), [id]);

  const data = loaded.status === 'ready' ? loaded.data : null;
  const back = () =>
    router.canGoBack() ? router.back() : router.replace('/(home)');

  return (
    <Screen
      header={
        <View style={styles.back}>
          <Button
            variant="quiet"
            icon="chevron-left"
            label={t('common.back')}
            onPress={back}
          />
        </View>
      }
    >
      {data?.shop ? (
        <ShopCard
          shop={data.shop}
          interests={data.interests}
          events={data.events}
          venues={data.venues}
        />
      ) : (
        <Text variant="body">
          {loaded.status === 'loading'
            ? t('common.loading')
            : loaded.status === 'error'
              ? t('common.error')
              : t('shop.notFound')}
        </Text>
      )}
    </Screen>
  );
}

function ShopCard({
  shop,
  interests,
  events,
  venues,
}: Omit<Awaited<ReturnType<typeof load>>, 'shop'> & { shop: Shop }) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const chosen = useAppStore(selectInterests);
  const plan = useAppStore(selectPlan);
  const now = useNow();
  const image = useShopImage(shop);
  const category = interests.find((interest) => interest.id === shop.category);
  const planned = plan?.stops.some((stop) => stop.shopId === shop.id) ?? false;
  const venue = venues.find(
    (candidate) =>
      candidate.id ===
      events.find((event) => event.id === plan?.eventId)?.venueId,
  );
  const reasons = reasonLabels(
    shop,
    reasonsFor(shop, chosen),
    chosen,
    interests,
    locale,
    t,
  );

  const toggle = () => {
    const store = useAppStore.getState();
    if (planned) store.removeStop(shop.id);
    else if (venue)
      store.addStop(
        {
          shopId: shop.id,
          location: shop.location,
          addedAt: appClock.now().toISOString(),
        },
        venue.location,
      );
  };

  return (
    <>
      <View style={styles.group}>
        <Text variant="title">{shop.name}</Text>
        <Text variant="body" color="textMuted">
          {shop.neighborhood}
        </Text>
        <Text variant="caption" color="textMuted">
          {shop.address}
        </Text>
      </View>
      <PhotoOrPlaceholder
        image={image}
        icon={interestIcon(interests, shop.category)}
        accessibilityLabel={shop.name}
        widePlaceholder
        categoryLabel={category ? localized(category.name, locale) : undefined}
      />
      <ReasonLine labels={reasons} />

      <View style={styles.actions}>
        {plan && (planned || venue) ? (
          <Button
            variant={planned ? 'secondary' : 'primary'}
            icon={planned ? 'minus' : 'plus'}
            label={planned ? t('shop.remove') : t('shop.addToDay')}
            onPress={toggle}
          />
        ) : null}
        <Button
          variant="secondary"
          icon="navigation"
          label={t('shop.directions')}
          accessibilityLabel={t('shop.directionsTo', { shop: shop.name })}
          onPress={() =>
            void Linking.openURL(
              directionsUrl(Platform.OS, shop.location),
            ).catch(() => {})
          }
        />
        <CheckinButton shop={shop} />
      </View>

      <Card>
        <HoursBlock shop={shop} now={now} locale={locale} />
      </Card>

      {shop.ownersPick ? (
        <Card>
          <Text variant="heading">{t('shop.ownersPick')}</Text>
          <Text variant="body">{localized(shop.ownersPick, locale)}</Text>
        </Card>
      ) : null}

      {shop.priceLevel !== null || shop.languagesSpoken.length > 0 ? (
        <Card>
          {shop.priceLevel !== null ? (
            <ListRow
              title={t('shop.price')}
              detail={t(`shop.price_${shop.priceLevel}`)}
            />
          ) : null}
          {shop.languagesSpoken.length > 0 ? (
            <Text variant="body">
              {t('shop.languages', {
                languages: formatLanguages(
                  shop.languagesSpoken,
                  locale,
                  (code) =>
                    t(`common.language.${code}`, { defaultValue: code }),
                ),
              })}
            </Text>
          ) : null}
        </Card>
      ) : null}

      <View style={styles.group}>
        <Text variant="caption" color="textMuted">
          {t('shop.sourceNote')}
        </Text>
        <Text variant="caption" color="textMuted">
          {t('shop.osmCredit')}
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  group: { gap: space.xs },
  actions: { gap: space.sm },
});
