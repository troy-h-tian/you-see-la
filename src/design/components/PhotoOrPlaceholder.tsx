import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { borderWidth, color, radius, size, space } from '../tokens';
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
  widePlaceholder?: boolean;
}

/** Shop photos are always a 4:3 rectangle with the credit below. Never cropped to a circle. */
export function PhotoOrPlaceholder({
  image,
  icon,
  accessibilityLabel,
  widePlaceholder = false,
}: PhotoOrPlaceholderProps) {
  if (image === null) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.frame,
          styles.placeholder,
          widePlaceholder && styles.wide,
        ]}
      >
        <View style={styles.rule} />
        <View style={styles.sign}>
          <Icon name={icon} size="md" color="text" />
        </View>
        <View style={styles.rule} />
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
    backgroundColor: color.surface,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space.xs,
    padding: space.sm,
    borderWidth: borderWidth.hairline,
    borderColor: color.border,
  },
  wide: {
    aspectRatio: size.widePlaceholderAspect,
    gap: space.sm,
    padding: space.xl,
  },
  rule: {
    flex: 1,
    height: borderWidth.hairline,
    backgroundColor: color.borderStrong,
  },
  sign: {
    padding: space.sm,
    borderWidth: borderWidth.rule,
    borderColor: color.text,
    borderRadius: radius.sm,
  },
});
