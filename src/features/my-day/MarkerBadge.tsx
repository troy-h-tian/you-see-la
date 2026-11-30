import { StyleSheet, View } from 'react-native';
import { Icon, Text, type IconName } from '@/design/components';
import { borderWidth, color, radius, size, space } from '@/design/tokens';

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
  const venue = props.kind === 'venue';
  return (
    <View
      style={[
        styles.badge,
        venue ? styles.venue : styles.outlined,
        props.kind === 'suggestion' && styles.round,
      ]}
    >
      <Icon
        name={icon[props.kind]}
        size="sm"
        color={venue ? 'surface' : 'text'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: size.mapMarker,
    minHeight: size.mapMarker,
    padding: space.xs,
    borderRadius: radius.sm,
    borderWidth: borderWidth.rule,
  },
  filled: { backgroundColor: color.accent, borderColor: color.text },
  venue: { backgroundColor: color.text, borderColor: color.text },
  round: { borderRadius: size.mapMarker / 2 },
  outlined: { backgroundColor: color.surface, borderColor: color.borderStrong },
});
