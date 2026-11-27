import { useRouter } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useTranslation } from 'react-i18next';
import { Button, Divider, ListRow, Screen, Text } from '@/design/components';
import { borderWidth, color, space } from '@/design/tokens';
import type { LatLng, Shop } from '@/domain/types';
import { formatTime } from '@/i18n/format';
import { selectLocale, useAppStore } from '@/state/store';
import { MarkerBadge } from './MarkerBadge';
import { regionFor } from './region';
import { walkingRoutes } from './routes';
import { StopControls } from './StopControls';
import { UndoSnackbar } from './UndoSnackbar';
import { useMyDay, type DayView } from './useMyDay';
import { usePlanActions } from './usePlanActions';

/** Legs with a precomputed walking route follow the streets; the rest are straight and dashed. */
const ROUTE_WIDTH = space.xs;
const ROUTE_DASH = [space.sm, space.sm];

const coordinate = (point: LatLng) => ({
  latitude: point.lat,
  longitude: point.lng,
});

export function MapScreen() {
  const { t } = useTranslation();
  const state = useMyDay();
  const view = state.status === 'ready' ? state.view : null;
  const actions = usePlanActions(view);

  if (!view) {
    const message =
      state.status === 'loading'
        ? t('common.loading')
        : state.status === 'error'
          ? t('common.error')
          : t('myDay.noEvent');
    return (
      <Screen edges={['top']}>
        <Text variant="title">{t('map.title')}</Text>
        <Text variant="body">{message}</Text>
      </Screen>
    );
  }
  return <MapContent view={view} actions={actions} />;
}

function MapContent({
  view,
  actions,
}: {
  view: DayView;
  actions: ReturnType<typeof usePlanActions>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useAppStore(selectLocale);
  const { height } = useWindowDimensions();
  const open = (shop: Shop) =>
    router.push({ pathname: '/shop/[id]', params: { id: shop.id } });

  const route = [
    view.origin,
    ...view.stops.map((shop) => shop.location),
    view.venue.location,
  ];
  const legs = route.slice(1).map((point, index) => {
    const from = route[index]!;
    const path = walkingRoutes.path(from, point);
    return { points: path ?? [from, point], walking: path !== null };
  });
  const region = regionFor([
    ...route,
    ...view.suggestions.map((stop) => stop.shop.location),
  ]);

  return (
    <Screen
      edges={['top']}
      scroll={false}
      footer={
        actions.pending ? (
          <UndoSnackbar pending={actions.pending} onUndo={actions.undo} />
        ) : undefined
      }
    >
      <Text variant="title">{t('map.title')}</Text>
      <View style={[styles.map, { height: height / 2 }]}>
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={region}
          accessibilityLabel={t('map.routeA11y', {
            venue: view.venue.name,
            count: view.stops.length,
          })}
        >
          {legs.map((leg, index) => (
            <Polyline
              key={`leg-${index}`}
              coordinates={leg.points.map(coordinate)}
              strokeColor={color.text}
              strokeWidth={ROUTE_WIDTH}
              lineDashPattern={leg.walking ? undefined : ROUTE_DASH}
            />
          ))}
          <Marker
            identifier="start"
            coordinate={coordinate(view.origin)}
            title={t('map.you')}
            accessibilityLabel={t('map.you')}
          >
            <MarkerBadge kind="start" />
          </Marker>
          <Marker
            identifier="venue"
            coordinate={coordinate(view.venue.location)}
            title={view.venue.name}
            description={t('map.venue')}
            accessibilityLabel={`${t('map.venue')}: ${view.venue.name}`}
          >
            <MarkerBadge kind="venue" />
          </Marker>
          {view.stops.map((shop, index) => (
            <Marker
              key={shop.id}
              identifier={`stop-${shop.id}`}
              coordinate={coordinate(shop.location)}
              title={shop.name}
              description={t('map.stop', { number: index + 1 })}
              accessibilityLabel={`${t('map.stop', { number: index + 1 })}: ${shop.name}`}
              onCalloutPress={() => open(shop)}
            >
              <MarkerBadge kind="stop" number={index + 1} />
            </Marker>
          ))}
          {view.suggestions.map((stop) => (
            <Marker
              key={stop.shop.id}
              identifier={`suggestion-${stop.shop.id}`}
              coordinate={coordinate(stop.shop.location)}
              title={stop.shop.name}
              description={t('map.addToRoute')}
              accessibilityLabel={t('map.suggestion', {
                shop: stop.shop.name,
                count: stop.detourMinutes,
              })}
              onCalloutPress={() => actions.add(stop.shop)}
            >
              <MarkerBadge kind="suggestion" />
            </Marker>
          ))}
        </MapView>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
      >
        <Text variant="heading">
          {t('myDay.leaveBy', { time: formatTime(view.leaveBy, locale) })}
        </Text>
        <Text variant="caption" color="textMuted">
          {legs.some((leg) => leg.walking)
            ? t('map.routeNoteWalking')
            : t('map.routeNote')}
        </Text>

        <Text variant="heading">{t('myDay.stopsTitle')}</Text>
        {view.stops.length === 0 ? (
          <Text variant="body" color="textMuted">
            {t('myDay.noStops')}
          </Text>
        ) : (
          view.stops.map((shop, index) => (
            <View key={shop.id} style={styles.stop}>
              <ListRow
                title={shop.name}
                subtitle={t('map.stop', { number: index + 1 })}
                onPress={() => open(shop)}
                accessibilityLabel={t('myDay.openShop', { shop: shop.name })}
              />
              <StopControls
                shop={shop}
                index={index}
                count={view.stops.length}
                onMove={actions.move}
                onRemove={actions.remove}
              />
            </View>
          ))
        )}

        <Divider />

        <Text variant="heading">{t('myDay.suggestedTitle')}</Text>
        {view.suggestions.length === 0 ? (
          <Text variant="body">
            {view.shopCount === 0 ? t('map.noShops') : t('myDay.nothingOpen')}
          </Text>
        ) : (
          view.suggestions.map((stop) => (
            <ListRow
              key={stop.shop.id}
              title={stop.shop.name}
              subtitle={t('myDay.detour', { count: stop.detourMinutes })}
              accessory={
                <Button
                  variant="secondary"
                  icon="plus"
                  label={t('map.addToRoute')}
                  accessibilityLabel={t('myDay.addStopNamed', {
                    shop: stop.shop.name,
                  })}
                  onPress={() => actions.add(stop.shop)}
                />
              }
            />
          ))
        )}

        <Text variant="caption" color="textMuted">
          {t('common.dataCredit')}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: {
    overflow: 'hidden',
    borderColor: color.border,
    borderWidth: borderWidth.hairline,
  },
  list: { flex: 1 },
  listContent: { gap: space.md, paddingBottom: space.lg },
  stop: { gap: space.xs },
});
