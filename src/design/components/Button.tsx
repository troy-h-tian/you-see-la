import { Pressable, StyleSheet, View } from 'react-native';
import {
  borderWidth,
  color,
  radius,
  size,
  space,
  type ColorToken,
} from '../tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type ButtonVariant = 'primary' | 'secondary' | 'quiet';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  icon?: IconName;
  /** Defaults to the label. Pass a fuller description when the label alone is ambiguous. */
  accessibilityLabel?: string;
  /** Read after the label, for example why the button is disabled. */
  accessibilityHint?: string;
}

const palette: Record<
  ButtonVariant,
  {
    bg: ColorToken | null;
    pressedBg: ColorToken;
    fg: ColorToken;
    border: ColorToken | null;
  }
> = {
  primary: {
    bg: 'accent',
    pressedBg: 'accentPressed',
    fg: 'onAccent',
    border: null,
  },
  secondary: {
    bg: 'surface',
    pressedBg: 'surfacePressed',
    fg: 'accent',
    border: 'borderStrong',
  },
  quiet: { bg: null, pressedBg: 'surfacePressed', fg: 'accent', border: null },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  icon,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const tone = palette[variant];
  const fg: ColorToken = disabled ? 'textMuted' : tone.fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        tone.border && {
          borderColor: color[disabled ? 'border' : tone.border],
          borderWidth: borderWidth.hairline,
        },
        disabled
          ? variant === 'quiet'
            ? null
            : styles.disabled
          : {
              backgroundColor: pressed
                ? color[tone.pressedBg]
                : tone.bg
                  ? color[tone.bg]
                  : undefined,
            },
      ]}
    >
      <View style={styles.row}>
        {icon ? <Icon name={icon} size="sm" color={fg} /> : null}
        <Text variant="label" color={fg} align="center">
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.control,
    minWidth: size.touchTarget,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  disabled: { backgroundColor: color.placeholder },
});
