// Shared accessibility checks for screen tests.
import { screen } from '@testing-library/react-native';

interface JsonNode {
  props: Record<string, unknown>;
  children: (JsonNode | string)[] | null;
}

/** Labels of pressable host elements that lack a role (accessibilityRole or role) or an accessibilityLabel. */
export function unlabeledPressables(): string[] {
  const problems: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node === 'string') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    const { props, children } = node as JsonNode;
    if (
      (props.onClick || props.onResponderRelease) &&
      (!(props.accessibilityRole ?? props.role) || !props.accessibilityLabel)
    ) {
      problems.push(
        String(props.accessibilityLabel ?? props.testID ?? 'unnamed'),
      );
    }
    (children ?? []).forEach(walk);
  };
  walk(screen.toJSON());
  return problems;
}
