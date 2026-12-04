import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { color, largeFontScale, size, space } from '../tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  leading?: ReactNode;
  /** Short value on the trailing side, such as "about 6 min". */
  detail?: string;
  /** A trailing control, such as a Button. Not combined with onPress. */
  accessory?: ReactNode;
  onPress?: () => void;
  /** Defaults to the title and subtitle. */
  accessibilityLabel?: string;
}

export function ListRow({
  title,
  subtitle,
  icon,
  leading,
  detail,
  accessory,
  onPress,
  accessibilityLabel,
}: ListRowProps) {
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= largeFontScale;
  const content = (
    <View style={[styles.row, stacked && styles.stacked]}>
      {leading ?? (icon ? <Icon name={icon} color="textMuted" /> : null)}
      <View style={styles.body}>
        <Text variant="label">{title}</Text>
        {subtitle ? (
          <Text variant="caption" color="textMuted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {detail ? (
        <Text variant="caption" color="textMuted">
          {detail}
        </Text>
      ) : null}
      {accessory}
      {onPress ? <Icon name="chevron-right" color="textMuted" /> : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ??
        [title, subtitle, detail].filter(Boolean).join(', ')
      }
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: size.control,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
  stacked: { flexDirection: 'column', alignItems: 'flex-start', gap: space.xs },
  body: { flexShrink: 1, flexGrow: 1, gap: space.xs },
  pressed: { backgroundColor: color.surfacePressed },
});
