import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Divider, ListRow, Text } from '@/design/components';
import { borderWidth, color, space } from '@/design/tokens';
import type { Shop } from '@/domain/types';
import { useShopImage } from '@/features/shop/useShopImage';
import { formatTime } from '@/i18n/format';
import { selectLocale, useAppStore } from '@/state/store';
import { MarkerBadge } from './MarkerBadge';
import { StopControls } from './StopControls';
import type { DayView } from './useMyDay';
import type { usePlanActions } from './usePlanActions';

/** The Stops sheet: the shop picked on the map, the legend, planned stops and shops to add. */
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
  const selectedImage = useShopImage(selection);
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
          <Text variant="heading">{selection.name}</Text>
          {selectedImage ? (
            <Text variant="caption" color="textMuted">
              {selectedImage.credit}
            </Text>
          ) : null}
          <Button
            label={selectedPlanned ? t('map.viewShop') : t('map.addToRoute')}
            onPress={() =>
              selectedPlanned ? onOpen(selection) : onAdd(selection)
            }
          />
          <Button
            variant="quiet"
            label={t('common.close')}
            onPress={onCloseSelection}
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

      {view.stops.length > 0 ? (
        <View style={styles.list}>
          <Text variant="heading">{t('myDay.stopsTitle')}</Text>
          {view.stops.map((shop, index) => (
            <View key={shop.id} style={styles.stop}>
              <ListRow
                title={shop.name}
                subtitle={t('map.stop', { number: index + 1 })}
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
                  onPress={() => onAdd(stop.shop)}
                />
              }
            />
          ))
        )}
      </View>

      <Text variant="caption" color="textMuted">
        {t('common.dataCredit')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  list: { gap: space.md },
  callout: { gap: space.sm },
  selection: {
    padding: space.md,
    backgroundColor: color.surface,
    borderColor: color.text,
    borderWidth: borderWidth.rule,
  },
  stop: { gap: space.xs },
});
