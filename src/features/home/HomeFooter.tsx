import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Icon, Text, type IconName } from '@/design/components';
import { borderWidth, color, radius, size, space } from '@/design/tokens';

export type Panel = 'schedule' | 'stops' | 'you';

const ITEMS = [
  { panel: 'schedule', icon: 'calendar', label: 'nav.schedule' },
  { panel: 'stops', icon: 'map', label: 'nav.stops' },
  { panel: 'you', icon: 'user', label: 'you.title' },
] as const satisfies readonly { panel: Panel; icon: IconName; label: string }[];

/** The bar under the home sheet. `selected` is the open panel, or null while the sheet is collapsed. */
export function HomeFooter({
  selected,
  onPress,
  onLayout,
}: {
  selected: Panel | null;
  onPress: (panel: Panel) => void;
  onLayout: (event: LayoutChangeEvent) => void;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { paddingBottom: insets.bottom }]}
      onLayout={onLayout}
    >
      {ITEMS.map((item) => {
        const active = selected === item.panel;
        const label = t(item.label);
        return (
          <Pressable
            key={item.panel}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onPress(item.panel)}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          >
            <View style={[styles.glyph, active && styles.selected]}>
              <Icon
                name={item.icon}
                size="sm"
                color={active ? 'text' : 'textMuted'}
              />
            </View>
            <Text
              variant="caption"
              color={active ? 'text' : 'textMuted'}
              accessible={false}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: color.surface,
    borderTopWidth: borderWidth.rule,
    borderTopColor: color.text,
  },
  item: {
    flex: 1,
    minHeight: size.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xs,
    gap: space.xs,
  },
  pressed: { backgroundColor: color.surfacePressed },
  glyph: {
    width: size.tabGlyphWidth,
    paddingVertical: space.xs,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  selected: { backgroundColor: color.placeholder },
});
