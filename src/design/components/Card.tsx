import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { borderWidth, color, space } from '../tokens';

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

/** A section opened by an ink rule, like a listing on a menu board. Sits on the ground, not in a box. */
export function Card({ children, onPress, accessibilityLabel }: CardProps) {
  if (onPress === undefined) {
    return <View style={styles.base}>{children}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.base, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderTopWidth: borderWidth.rule,
    borderTopColor: color.text,
    paddingTop: space.md,
    paddingBottom: space.sm,
    gap: space.md,
  },
  pressed: { backgroundColor: color.surfacePressed },
});
