import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { borderWidth, color, radius, space } from '../tokens';

interface StaticCardProps {
  children: ReactNode;
  onPress?: undefined;
  accessibilityLabel?: undefined;
}

interface PressableCardProps {
  children: ReactNode;
  onPress: () => void;
  /** Required: a pressable card is read as one control. */
  accessibilityLabel: string;
}

export type CardProps = StaticCardProps | PressableCardProps;

export function Card({ children, onPress, accessibilityLabel }: CardProps) {
  if (onPress === undefined) {
    return <View style={[styles.base, styles.idle]}>{children}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        pressed ? styles.pressed : styles.idle,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    borderWidth: borderWidth.hairline,
    borderColor: color.border,
    padding: space.lg,
    gap: space.md,
    overflow: 'hidden',
  },
  idle: { backgroundColor: color.surface },
  pressed: { backgroundColor: color.surfacePressed },
});
