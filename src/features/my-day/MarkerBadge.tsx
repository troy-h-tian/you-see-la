import { StyleSheet, View } from 'react-native';
import { Icon, Text, type IconName } from '@/design/components';
import { borderWidth, color, radius, size, space } from '@/design/tokens';

/**
 * Map markers tell kinds apart by glyph as well as color: a person for the start,
 * a star for the venue, the stop's number, and a plus for a shop you could add.
 */
export function MarkerBadge(
  props: { mapTarget?: boolean } & (
    | { kind: 'start' | 'venue' | 'suggestion' }
    | { kind: 'stop'; number: number }
  ),
) {
  const badge =
    props.kind === 'stop' ? (
      <View style={[styles.badge, styles.filled]}>
        <Text variant="label" color="onAccent">
          {String(props.number)}
        </Text>
      </View>
    ) : (
      <StaticBadge kind={props.kind} />
    );
  return props.mapTarget ? (
    <View style={styles.target} collapsable={false}>
      {badge}
    </View>
  ) : (
    badge
  );
}

const staticIcon: Record<'start' | 'venue' | 'suggestion', IconName> = {
  start: 'user',
  venue: 'star',
  suggestion: 'plus',
};

function StaticBadge({ kind }: { kind: keyof typeof staticIcon }) {
  const venue = kind === 'venue';
  return (
    <View
      style={[
        styles.badge,
        venue ? styles.venue : styles.outlined,
        kind === 'suggestion' && styles.round,
      ]}
    >
      <Icon
        name={staticIcon[kind]}
        size="sm"
        color={venue ? 'surface' : 'text'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  target: {
    minWidth: size.touchTarget,
    minHeight: size.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
