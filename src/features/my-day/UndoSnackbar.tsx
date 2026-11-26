import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Text } from '@/design/components';
import { borderWidth, color, radius, space } from '@/design/tokens';
import type { PendingUndo } from './usePlanActions';

export function UndoSnackbar({
  pending,
  onUndo,
}: {
  pending: PendingUndo;
  onUndo: () => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.bar} accessibilityLiveRegion="polite">
      <View style={styles.message}>
        <Text variant="body">{pending.message}</Text>
      </View>
      <Button
        variant="quiet"
        icon="rotate-ccw"
        label={t('myDay.undo')}
        accessibilityLabel={t('myDay.undoNamed', { shop: pending.shopName })}
        onPress={onUndo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    backgroundColor: color.surface,
    borderColor: color.borderStrong,
    borderWidth: borderWidth.hairline,
    borderRadius: radius.md,
  },
  message: { flexGrow: 1, flexShrink: 1 },
});
