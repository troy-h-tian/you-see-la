import { useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { borderWidth, color, space } from '@/design/tokens';
import type { LatLng, Shop } from '@/domain/types';
import { interestIcon } from './icons';
import { MarkerBadge, ShopMarkerBadge } from './MarkerBadge';
import { regionFor } from './region';
import { walkingRoutes } from './routes';
import type { DayView } from './useMyDay';

/** Legs with a precomputed walking route follow the streets; the rest are straight and dashed. */
const ROUTE_WIDTH = borderWidth.rule;
const ROUTE_DASH = [space.sm, space.sm];

const coordinate = (point: LatLng) => ({
  latitude: point.lat,
  longitude: point.lng,
});

/** The full-screen map under the home sheet. Until the day loads it shows the area around `center`. */
export function RouteMap({
  view,
  center,
  bottomPadding,
  onSelect,
  onDeselect,
}: {
  view: DayView | null;
  center: LatLng;
  /** Height covered by the sheet and the footer, so the route is framed above them. */
  bottomPadding: number;
  onSelect: (shop: Shop) => void;
  onDeselect: () => void;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const map = useRef<MapView>(null);

  const route = view
    ? [
        view.origin,
        ...view.stops.map((shop) => shop.location),
        view.venue.location,
      ]
    : [];
  const legs = route.slice(1).map((point, index) => {
    const from = route[index]!;
    const path = walkingRoutes.path(from, point);
    return { points: path ?? [from, point], walking: path !== null };
  });
  const region = regionFor(
    view
      ? [...route, ...view.suggestions.map((stop) => stop.shop.location)]
      : [center],
  );

  // The day usually loads after the map mounts, so frame the route once it arrives.
  const eventId = view?.event.id;
  const framed = useRef<string | null>(null);
  useEffect(() => {
    if (!eventId || framed.current === eventId) return;
    framed.current = eventId;
    map.current?.animateToRegion(region, 0);
  }, [eventId, region]);

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={region}
      mapPadding={{
        top: insets.top,
        right: 0,
        bottom: bottomPadding,
        left: 0,
      }}
      mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
      toolbarEnabled={false}
      showsPointsOfInterests={false}
      onPress={onDeselect}
      accessibilityLabel={
        view
          ? t('map.routeA11y', {
              venue: view.venue.name,
              count: view.stops.length,
            })
          : t('map.title')
      }
    >
      {view ? (
        <>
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
              onPress={() => onSelect(shop)}
            >
              <ShopMarkerBadge
                shop={shop}
                icon={interestIcon(view.interests, shop.category)}
                number={index + 1}
              />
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
              onPress={() => onSelect(stop.shop)}
            >
              <ShopMarkerBadge
                shop={stop.shop}
                icon={interestIcon(view.interests, stop.shop.category)}
              />
            </Marker>
          ))}
        </>
      ) : null}
    </MapView>
  );
}
