import { StyleSheet, View } from 'react-native';
import { Chip } from '@/design/components';
import { space } from '@/design/tokens';

export function ReasonLine({ labels }: { labels: readonly string[] }) {
  if (labels.length === 0) return null;
  return (
    <View style={styles.reasons}>
      {labels.map((label) => (
        <Chip key={label} label={label} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
