import { StyleSheet, View } from 'react-native';
import { Icon, Text, type IconName } from '@/design/components';
import { borderWidth, color, radius, space } from '@/design/tokens';

/**
 * Map markers tell kinds apart by glyph as well as color: a person for the start,
 * a star for the venue, the stop's number, and a plus for a shop you could add.
 */
export function MarkerBadge(
  props:
    | { kind: 'start' | 'venue' | 'suggestion' }
    | { kind: 'stop'; number: number },
) {
  if (props.kind === 'stop') {
    return (
      <View style={[styles.badge, styles.filled]}>
        <Text variant="label" color="onAccent">
          {String(props.number)}
        </Text>
      </View>
    );
  }
  const icon: Record<typeof props.kind, IconName> = {
    start: 'user',
    venue: 'star',
    suggestion: 'plus',
  };
  const filled = props.kind === 'venue';
  return (
    <View style={[styles.badge, filled ? styles.filled : styles.outlined]}>
      <Icon
        name={icon[props.kind]}
        size="sm"
        color={filled ? 'onAccent' : 'text'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: space.xxl,
    minHeight: space.xxl,
    padding: space.xs,
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
  },
  filled: { backgroundColor: color.accent, borderColor: color.accentPressed },
  outlined: { backgroundColor: color.surface, borderColor: color.borderStrong },
});
