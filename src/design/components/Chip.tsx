import { Pressable, StyleSheet, View } from 'react-native';
import { borderWidth, color, radius, size, space } from '../tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface ChipBase {
  label: string;
  icon?: IconName;
}

/** A selectable chip, for picking interests. Selection shows as a filled chip with a check, not by color alone. */
interface SelectableChipProps extends ChipBase {
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

/** A static chip, for showing why a shop is recommended. */
interface TagChipProps extends ChipBase {
  selected?: undefined;
  onToggle?: undefined;
  disabled?: undefined;
}

export type ChipProps = SelectableChipProps | TagChipProps;

export function Chip(props: ChipProps) {
  const { label, icon } = props;
  if (props.onToggle === undefined) {
    return (
      <View style={[styles.base, styles.tag]}>
        {icon ? <Icon name={icon} size="sm" color="textMuted" /> : null}
        <Text variant="caption" color="text">
          {label}
        </Text>
      </View>
    );
  }
  const { selected, onToggle, disabled = false } = props;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.base,
        styles.selectable,
        selected
          ? styles.selected
          : { backgroundColor: color[pressed ? 'surfacePressed' : 'surface'] },
        disabled && !selected ? styles.disabled : null,
      ]}
    >
      <Icon
        name={selected ? 'check' : (icon ?? 'plus')}
        size="sm"
        color={selected ? 'onAccent' : 'textMuted'}
      />
      <Text
        variant="label"
        color={selected ? 'onAccent' : disabled ? 'textMuted' : 'text'}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  tag: { backgroundColor: color.placeholder, paddingVertical: space.xs },
  selectable: {
    minHeight: size.touchTarget,
    paddingVertical: space.sm,
    borderWidth: borderWidth.hairline,
    borderColor: color.borderStrong,
  },
  selected: { backgroundColor: color.accent, borderColor: color.accent },
  disabled: { borderColor: color.border },
});
