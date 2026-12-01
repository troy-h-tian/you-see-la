import Feather from '@expo/vector-icons/Feather';
import {
  color,
  iconSize,
  type ColorToken,
  type IconSizeToken,
} from '../tokens';

/** The Feather glyphs the app uses. Keeping the list closed stops a second visual style from creeping in. */
export const iconNames = [
  'map-pin',
  'map',
  'navigation',
  'clock',
  'calendar',
  'plus',
  'minus',
  'check',
  'x',
  'chevron-right',
  'chevron-left',
  'chevron-up',
  'chevron-down',
  'external-link',
  'globe',
  'user',
  'star',
  'info',
  'coffee',
  'shopping-bag',
  'gift',
  'music',
  'book-open',
  'image',
  'scissors',
  'disc',
  'award',
  'film',
  'feather',
  'package',
  'sun',
  'heart',
  'tag',
  'rotate-ccw',
  'arrow-up',
  'arrow-down',
  'trash-2',
] as const;

export type IconName = (typeof iconNames)[number];

export interface IconProps {
  name: IconName;
  size?: IconSizeToken;
  color?: ColorToken;
  /** Spoken description. Omit for decorative icons next to text that says the same thing. */
  accessibilityLabel?: string;
}

export function Icon({
  name,
  size = 'md',
  color: tone = 'text',
  accessibilityLabel,
}: IconProps) {
  return (
    <Feather
      name={name}
      size={iconSize[size]}
      color={color[tone]}
      accessible={accessibilityLabel !== undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityLabel === undefined ? undefined : 'image'}
      importantForAccessibility={
        accessibilityLabel === undefined ? 'no-hide-descendants' : 'yes'
      }
    />
  );
}
