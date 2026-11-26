import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { color, radius, size, space } from '../tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ShopImage {
  source: ImageSourcePropType;
  /** Shown under the photo, always. */
  credit: string;
}

export interface PhotoOrPlaceholderProps {
  /** Null for the common case: most shops have no photo with permission. */
  image: ShopImage | null;
  /** The shop's category icon, shown in the placeholder. */
  icon: IconName;
  /** Describes the photo, or names the shop for the placeholder. */
  accessibilityLabel: string;
}

/** Shop photos are always a 4:3 rectangle with the credit below. Never cropped to a circle. */
export function PhotoOrPlaceholder({
  image,
  icon,
  accessibilityLabel,
}: PhotoOrPlaceholderProps) {
  if (image === null) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[styles.frame, styles.placeholder]}
      >
        <Icon name={icon} size="lg" color="textMuted" />
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <Image
        source={image.source}
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        resizeMode="cover"
        style={styles.frame}
      />
      <Text variant="caption" color="textMuted">
        {image.credit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  frame: {
    width: '100%',
    aspectRatio: size.photoAspect,
    borderRadius: radius.md,
  },
  placeholder: {
    backgroundColor: color.placeholder,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
