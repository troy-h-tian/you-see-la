import { StyleSheet, View } from 'react-native';
import { borderWidth, color, space, type SpaceToken } from '../tokens';

export interface DividerProps {
  /** Space above and below the line. */
  inset?: SpaceToken;
}

export function Divider({ inset = 'none' }: DividerProps) {
  return (
    <View
      style={[styles.line, { marginVertical: space[inset] }]}
      importantForAccessibility="no"
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: borderWidth.hairline,
    backgroundColor: color.border,
    alignSelf: 'stretch',
  },
});
