import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useTranslation } from 'react-i18next';
import { Button, Divider, ListRow, Screen, Text } from '@/design/components';
import { borderWidth, color, largeFontScale, space } from '@/design/tokens';
import type { LatLng, Shop } from '@/domain/types';
import { formatTime } from '@/i18n/format';
import { selectLocale, useAppStore } from '@/state/store';
import { MarkerBadge } from './MarkerBadge';
import { regionFor } from './region';
import { walkingRoutes } from './routes';
import { StopControls } from './StopControls';
import { useMyDay, type DayView } from './useMyDay';
import { usePlanActions } from './usePlanActions';

/** Legs with a precomputed walking route follow the streets; the rest are straight and dashed. */
const UNDO_MS = 5_000;
const ROUTE_WIDTH = borderWidth.rule;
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
  const { height, fontScale } = useWindowDimensions();
  const [selected, setSelected] = useState<Shop | null>(null);
  const [undo, setUndo] = useState<{ shop: Shop; eventId: string } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const add = (shop: Shop) => {
    actions.add(shop);
    setSelected(null);
    if (timer.current) clearTimeout(timer.current);
    setUndo({ shop, eventId: view.event.id });
    timer.current = setTimeout(() => setUndo(null), UNDO_MS);
  };
  const pending =
    undo?.eventId === view.event.id &&
    view.stops.some((shop) => shop.id === undo.shop.id)
      ? undo.shop
      : null;
  const selection =
    selected &&
    (view.stops.some((shop) => shop.id === selected.id) ||
      view.suggestions.some(({ shop }) => shop.id === selected.id))
      ? selected
      : null;
  const late = view.timeline.some(
    (entry) => entry.kind === 'leave' && entry.late,
  );
  const selectedPlanned = view.stops.some((shop) => shop.id === selection?.id);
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
      footer={
        pending ? (
          <View style={styles.callout} accessibilityLiveRegion="polite">
            <Text variant="label">
              {t('map.stopAdded', { shop: pending.name })}
            </Text>
            <Button
              variant="secondary"
              label={t('map.undo')}
              onPress={() => {
                actions.remove(pending.id);
                setUndo(null);
              }}
            />
          </View>
        ) : undefined
      }
    >
      <Text variant="title">{t('map.title')}</Text>
      <Text variant="heading">
        {late
          ? t('myDay.leaveNow')
          : t('myDay.leaveBy', { time: formatTime(view.leaveBy, locale) })}
      </Text>
      <View
        style={[
          styles.map,
          { height: height / (fontScale >= largeFontScale ? 3 : 2) },
        ]}
      >
        <MapView
          style={StyleSheet.absoluteFill}
          initialRegion={region}
          mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
          toolbarEnabled={false}
          showsPointsOfInterests={false}
          onPress={() => setSelected(null)}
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
            accessibilityLabel={t('map.you')}
          >
            <MarkerBadge kind="start" />
          </Marker>
          <Marker
            identifier="venue"
            coordinate={coordinate(view.venue.location)}
            accessibilityLabel={`${t('map.venue')}: ${view.venue.name}`}
          >
            <MarkerBadge kind="venue" />
          </Marker>
          {view.stops.map((shop, index) => (
            <Marker
              key={shop.id}
              identifier={`stop-${shop.id}`}
              coordinate={coordinate(shop.location)}
              accessibilityLabel={`${t('map.stop', { number: index + 1 })}: ${shop.name}`}
              stopPropagation
              onPress={() => setSelected(shop)}
            >
              <MarkerBadge kind="stop" number={index + 1} />
            </Marker>
          ))}
          {view.suggestions.map((stop) => (
            <Marker
              key={stop.shop.id}
              identifier={`suggestion-${stop.shop.id}`}
              coordinate={coordinate(stop.shop.location)}
              accessibilityLabel={t('map.suggestion', {
                shop: stop.shop.name,
                count: stop.detourMinutes,
              })}
              stopPropagation
              onPress={() => setSelected(stop.shop)}
            >
              <MarkerBadge kind="suggestion" />
            </Marker>
          ))}
        </MapView>
      </View>

      {selection ? (
        <View style={[styles.callout, styles.markerCallout]}>
          <Text variant="heading">{selection.name}</Text>
          <Button
            label={selectedPlanned ? t('map.viewShop') : t('map.addToRoute')}
            onPress={() => (selectedPlanned ? open(selection) : add(selection))}
          />
          <Button
            variant="quiet"
            label={t('common.close')}
            onPress={() => setSelected(null)}
          />
        </View>
      ) : null}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <MarkerBadge kind="start" />
          <Text variant="caption">{t('map.start')}</Text>
        </View>
        <View style={styles.legendItem}>
          <MarkerBadge kind="venue" />
          <Text variant="caption">{t('map.venue')}</Text>
        </View>
        <View style={styles.legendItem}>
          <MarkerBadge kind="stop" number={1} />
          <Text variant="caption">{t('map.planned')}</Text>
        </View>
        <View style={styles.legendItem}>
          <MarkerBadge kind="suggestion" />
          <Text variant="caption">{t('map.suggested')}</Text>
        </View>
      </View>
      <View style={styles.list}>
        {view.stops.length > 0 ? (
          <>
            <Text variant="heading">{t('myDay.stopsTitle')}</Text>
            {view.stops.map((shop, index) => (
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
            ))}
          </>
        ) : null}

        <Divider />

        <Text variant="heading">{t('myDay.suggestedTitle')}</Text>
        {view.suggestions.length === 0 ? (
          <Text variant="body">
            {view.shopCount === 0
              ? t('map.noShops')
              : view.allShopsClosed
                ? t('myDay.nothingOpen')
                : t('myDay.noMatches')}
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
                  onPress={() => add(stop.shop)}
                />
              }
            />
          ))
        )}

        <Text variant="caption" color="textMuted">
          {t('common.dataCredit')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: {
    overflow: 'hidden',
    borderColor: color.border,
    borderWidth: borderWidth.hairline,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  list: { gap: space.md },
  callout: { gap: space.sm },
  markerCallout: {
    padding: space.md,
    backgroundColor: color.surface,
    borderColor: color.text,
    borderWidth: borderWidth.rule,
  },
  stop: { gap: space.xs },
});
