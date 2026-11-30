import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/design/components';
import { space } from '@/design/tokens';
import type { Shop } from '@/domain/types';

/** Earlier, Later and Remove for one planned stop. */
export function StopControls({
  shop,
  index,
  count,
  onMove,
  onRemove,
}: {
  shop: Shop;
  index: number;
  count: number;
  onMove: (from: number, to: number) => void;
  onRemove: (shopId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      {index > 0 ? (
        <Button
          variant="quiet"
          icon="arrow-up"
          label={t('myDay.earlier')}
          accessibilityLabel={t('myDay.moveUp', { shop: shop.name })}
          onPress={() => onMove(index, index - 1)}
        />
      ) : null}
      {index < count - 1 ? (
        <Button
          variant="quiet"
          icon="arrow-down"
          label={t('myDay.later')}
          accessibilityLabel={t('myDay.moveDown', { shop: shop.name })}
          onPress={() => onMove(index, index + 1)}
        />
      ) : null}
      <Button
        variant="secondary"
        icon="trash-2"
        label={t('myDay.removeStop')}
        accessibilityLabel={t('myDay.removeStopNamed', { shop: shop.name })}
        onPress={() => onRemove(shop.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
