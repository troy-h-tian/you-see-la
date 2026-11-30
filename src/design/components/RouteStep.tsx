import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  borderWidth,
  color,
  largeFontScale,
  radius,
  size,
  space,
} from '../tokens';
import { Icon } from './Icon';
import { Text } from './Text';

/** A waypoint on the line, a stop you chose, or where the day ends. */
export type RouteNode = 'point' | 'leave' | 'stop' | 'end';

export interface RouteStepProps {
  time: string;
  title: string;
  subtitle?: string;
  node?: RouteNode;
  /** The first step has no line above its marker, and the last none below. */
  first?: boolean;
  last?: boolean;
  onPress?: () => void;
  /** Defaults to the time, title and subtitle. */
  accessibilityLabel?: string;
  /** Shown under the title, such as controls for a stop or a warning. */
  children?: ReactNode;
}

/** One step of the day drawn as a strip map: time, then the route line and its marker, then what happens there. */
export function RouteStep({
  time,
  title,
  subtitle,
  node = 'point',
  first = false,
  last = false,
  onPress,
  accessibilityLabel,
  children,
}: RouteStepProps) {
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= largeFontScale;
  const text = (
    <View style={styles.text}>
      {stacked ? <Text variant="label">{time}</Text> : null}
      <Text variant={node === 'stop' || node === 'leave' ? 'heading' : 'label'}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="caption" color="textMuted">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View style={styles.row}>
      {stacked ? null : (
        <View style={styles.time}>
          <Text variant="label">{time}</Text>
        </View>
      )}
      <View style={styles.rail} importantForAccessibility="no-hide-descendants">
        <View style={[styles.lineAbove, first && styles.noLine]} />
        <View style={[styles.node, nodeStyles[node]]} />
        <View style={[styles.lineBelow, last && styles.noLine]} />
      </View>
      <View style={[styles.body, !last && styles.bodyGap]}>
        {onPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              accessibilityLabel ??
              [time, title, subtitle].filter(Boolean).join(', ')
            }
            onPress={onPress}
            style={({ pressed }) => [styles.header, pressed && styles.pressed]}
          >
            {text}
            <Icon name="chevron-right" color="textMuted" />
          </Pressable>
        ) : (
          <View
            style={[
              styles.header,
              styles.static,
              node === 'leave' && styles.departure,
            ]}
          >
            {text}
          </View>
        )}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  time: { width: size.timeColumn, paddingTop: space.md },
  rail: { width: size.routeNode, alignItems: 'center' },
  lineAbove: {
    width: borderWidth.rule,
    height: space.lg,
    backgroundColor: color.text,
  },
  lineBelow: { width: borderWidth.rule, flex: 1, backgroundColor: color.text },
  noLine: { backgroundColor: 'transparent' },
  node: {
    width: size.routeNode,
    height: size.routeNode,
    borderWidth: borderWidth.rule,
    borderColor: color.text,
  },
  body: { flex: 1, gap: space.xs },
  bodyGap: { paddingBottom: space.sm },
  header: {
    minHeight: size.touchTarget,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    paddingTop: space.md,
  },
  text: { flex: 1, gap: space.xs },
  static: { minHeight: size.routeNode + space.lg },
  departure: {
    backgroundColor: color.placeholder,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginTop: space.xs,
  },
  pressed: { backgroundColor: color.surfacePressed },
});

const nodeStyles = StyleSheet.create({
  point: { backgroundColor: color.bg },
  leave: { backgroundColor: color.text, borderRadius: size.routeNode / 2 },
  stop: { backgroundColor: color.accent },
  end: { backgroundColor: color.text },
});
