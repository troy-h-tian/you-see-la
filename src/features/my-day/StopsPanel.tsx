import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Divider,
  ListRow,
  PhotoOrPlaceholder,
  Text,
} from '@/design/components';
import { borderWidth, color, size, space } from '@/design/tokens';
import type { Interest, Shop } from '@/domain/types';
import { useShopImage } from '@/features/shop/useShopImage';
import { formatTime } from '@/i18n/format';
import { selectLocale, useAppStore } from '@/state/store';
import { interestIcon } from './icons';
import { StopControls } from './StopControls';
import type { DayView } from './useMyDay';
import type { usePlanActions } from './usePlanActions';

/** The Stops sheet: the shop picked on the map, planned stops and shops to add. */
export function StopsPanel({
  view,
  actions,
  selection,
  pending,
  onAdd,
  onOpen,
  onCloseSelection,
  onUndo,
}: {
  view: DayView;
  actions: ReturnType<typeof usePlanActions>;
  selection: Shop | null;
  /** The stop just added, while it can still be taken back. */
  pending: Shop | null;
  onAdd: (shop: Shop) => void;
  onOpen: (shop: Shop) => void;
  onCloseSelection: () => void;
  onUndo: (shop: Shop) => void;
}) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const late = view.timeline.some(
    (entry) => entry.kind === 'leave' && entry.late,
  );
  const selectedPlanned = view.stops.some((shop) => shop.id === selection?.id);

  return (
    <>
      <Text variant="title">{t('nav.stops')}</Text>
      <Text variant="heading">
        {late
          ? t('myDay.leaveNow')
          : t('myDay.leaveBy', { time: formatTime(view.leaveBy, locale) })}
      </Text>

      {pending ? (
        <View style={styles.callout} accessibilityLiveRegion="polite">
          <Text variant="label">
            {t('map.stopAdded', { shop: pending.name })}
          </Text>
          <Button
            variant="secondary"
            label={t('map.undo')}
            onPress={() => onUndo(pending)}
          />
        </View>
      ) : null}

      {selection ? (
        <View style={[styles.callout, styles.selection]}>
          <View style={styles.selectionHeader}>
            <ShopArtwork shop={selection} interests={view.interests} />
            <View style={styles.selectionTitle}>
              <Text variant="heading">{selection.name}</Text>
            </View>
          </View>
          {selectedPlanned ? null : (
            <Button
              label={t('map.addToRoute')}
              onPress={() => onAdd(selection)}
            />
          )}
          <Button
            variant={selectedPlanned ? 'primary' : 'secondary'}
            label={t('map.viewShop')}
            onPress={() => onOpen(selection)}
          />
          <Button
            variant="quiet"
            label={t('common.close')}
            onPress={onCloseSelection}
          />
        </View>
      ) : null}

      {view.stops.length > 0 ? (
        <View style={styles.list}>
          <Text variant="heading">{t('myDay.stopsTitle')}</Text>
          {view.stops.map((shop, index) => (
            <View key={shop.id} style={styles.stop}>
              <ListRow
                title={shop.name}
                subtitle={t('map.stop', { number: index + 1 })}
                leading={<ShopArtwork shop={shop} interests={view.interests} />}
                onPress={() => onOpen(shop)}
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
        </View>
      ) : null}

      <Divider />

      <View style={styles.list}>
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
            <View key={stop.shop.id} style={styles.suggestion}>
              <View style={styles.grow}>
                <ListRow
                  title={stop.shop.name}
                  subtitle={t('myDay.detour', { count: stop.detourMinutes })}
                  leading={
                    <ShopArtwork shop={stop.shop} interests={view.interests} />
                  }
                  onPress={() => onOpen(stop.shop)}
                  accessibilityLabel={t('myDay.openShop', {
                    shop: stop.shop.name,
                  })}
                />
              </View>
              <Button
                variant="secondary"
                icon="plus"
                label={t('map.addToRoute')}
                accessibilityLabel={t('myDay.addStopNamed', {
                  shop: stop.shop.name,
                })}
                onPress={() => onAdd(stop.shop)}
              />
            </View>
          ))
        )}
      </View>

      <Text variant="caption" color="textMuted">
        {t('common.dataCredit')}
      </Text>
    </>
  );
}

function ShopArtwork({
  shop,
  interests,
}: {
  shop: Shop;
  interests: readonly Interest[];
}) {
  const image = useShopImage(shop);
  return (
    <View style={styles.thumbnail}>
      <PhotoOrPlaceholder
        compact
        image={image}
        icon={interestIcon(interests, shop.category)}
        accessibilityLabel={shop.name}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  callout: { gap: space.sm },
  selection: {
    padding: space.md,
    backgroundColor: color.surface,
    borderColor: color.text,
    borderWidth: borderWidth.rule,
  },
  selectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  selectionTitle: { flex: 1 },
  thumbnail: { width: size.shopThumbnailWidth },
  stop: { gap: space.xs },
  suggestion: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.md,
  },
  grow: { flexGrow: 1, flexShrink: 1 },
});
