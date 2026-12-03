import BottomSheet, {
  BottomSheetScrollView,
  useBottomSheetTimingConfigs,
} from '@gorhom/bottom-sheet';
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  borderWidth,
  color,
  motion,
  radius,
  sheet,
  space,
} from '@/design/tokens';
import { useReduceMotion } from '@/design/useReduceMotion';

/** Collapsed to the handle, half open, or open up to the status bar. */
export type SheetIndex = 0 | 1 | 2;

const SNAP_POINTS = [sheet.collapsed, sheet.half, '100%'];
const STATE_KEYS = ['sheet.collapsed', 'sheet.half', 'sheet.full'] as const;
const LAST: SheetIndex = 2;

/**
 * The sheet over the home map. Its position is controlled: the parent passes `index`
 * and hears about drags through `onIndexChange`. Snaps slide at motion.standard, never spring,
 * and jump straight there under Reduce Motion.
 */
export function MapSheet({
  index,
  onIndexChange,
  title,
  children,
}: {
  index: SheetIndex;
  onIndexChange: (index: SheetIndex) => void;
  /** Names what the sheet holds, for the handle's accessibility label. */
  title: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const animationConfigs = useBottomSheetTimingConfigs({
    duration: reduceMotion ? 0 : motion.standard,
  });
  const ref = useRef<BottomSheet>(null);
  const current = useRef<SheetIndex>(index);

  useEffect(() => {
    if (current.current === index) return;
    current.current = index;
    ref.current?.snapToIndex(index);
  }, [index]);

  const move = (to: SheetIndex) => {
    current.current = to;
    ref.current?.snapToIndex(to);
    onIndexChange(to);
  };

  return (
    <BottomSheet
      ref={ref}
      index={index}
      snapPoints={SNAP_POINTS}
      enableDynamicSizing={false}
      topInset={insets.top}
      animateOnMount={false}
      animationConfigs={animationConfigs}
      handleComponent={null}
      backgroundStyle={styles.background}
      onChange={(next) => {
        const settled = Math.max(0, Math.min(LAST, next)) as SheetIndex;
        current.current = settled;
        onIndexChange(settled);
      }}
    >
      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel={t('sheet.a11y', { title })}
        accessibilityValue={{ text: t(STATE_KEYS[index]) }}
        accessibilityActions={[
          { name: 'increment', label: t('sheet.expand') },
          { name: 'decrement', label: t('sheet.collapse') },
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'increment' && index < LAST)
            move((index + 1) as SheetIndex);
          if (nativeEvent.actionName === 'decrement' && index > 0)
            move((index - 1) as SheetIndex);
        }}
        onPress={() => move(index === 0 ? 1 : 0)}
        style={styles.handle}
      >
        <View style={styles.grip} />
      </Pressable>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        {children}
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: color.surface,
    borderTopWidth: borderWidth.rule,
    borderColor: color.text,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  handle: {
    height: sheet.collapsed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grip: {
    width: sheet.handleWidth,
    height: sheet.handleHeight,
    borderRadius: radius.sm,
    backgroundColor: color.borderStrong,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xxl,
    gap: space.xl,
  },
});
