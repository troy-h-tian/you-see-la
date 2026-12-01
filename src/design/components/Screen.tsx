import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { borderWidth, color, space } from '../tokens';

export interface ScreenProps {
  children: ReactNode;
  /** Scrolling is on by default so content survives the largest text sizes. */
  scroll?: boolean;
  /** Pinned below the scrolling content, for a screen's main action. */
  footer?: ReactNode;
  header?: ReactNode;
  /** Tab screens pass ['top'] because the tab bar handles the bottom inset. */
  edges?: Edge[];
}

export function Screen({
  children,
  scroll = true,
  footer,
  header,
  edges = ['top', 'bottom'],
}: ScreenProps) {
  return (
    <SafeAreaView edges={edges} style={styles.root}>
      {header ? <View style={styles.header}>{header}</View> : null}
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  fill: { flex: 1 },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.xxl,
    gap: space.xl,
  },
  header: { paddingHorizontal: space.xl, paddingTop: space.sm },
  footer: {
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    gap: space.sm,
    borderTopWidth: borderWidth.hairline,
    borderTopColor: color.border,
  },
});
