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
  categoryLabel?: string;
}

/** Shop images always keep their credit visible. */
export function PhotoOrPlaceholder({
  image,
  icon,
  accessibilityLabel,
  widePlaceholder = false,
  categoryLabel,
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
          widePlaceholder ? styles.wide : styles.photoAspect,
        ]}
      >
        {categoryLabel ? null : <View style={styles.rule} />}
        <View style={styles.sign}>
          <Icon
            name={icon}
            size={widePlaceholder ? 'lg' : 'md'}
            color="surface"
          />
        </View>
        {categoryLabel ? (
          <View style={styles.category}>
            <Text variant="heading">{categoryLabel}</Text>
          </View>
        ) : null}
        <View style={styles.rule} />
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.frame,
          widePlaceholder ? styles.editorialPhoto : styles.photoAspect,
        ]}
      >
        <Image
          source={image.source}
          accessible={false}
          resizeMode="cover"
          style={styles.image}
        />
      </View>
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
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  photoAspect: { aspectRatio: size.photoAspect },
  editorialPhoto: { aspectRatio: size.editorialPhotoAspect },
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
    minHeight: size.shopPlate,
    gap: space.md,
    justifyContent: 'flex-start',
    padding: space.lg,
  },
  category: { flexShrink: 1 },
  rule: {
    flex: 1,
    height: borderWidth.hairline,
    backgroundColor: color.borderStrong,
  },
  sign: {
    padding: space.sm,
    backgroundColor: color.text,
    borderWidth: borderWidth.rule,
    borderColor: color.text,
    borderRadius: radius.sm,
  },
});
