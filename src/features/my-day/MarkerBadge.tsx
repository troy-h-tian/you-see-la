import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Icon, Text, type IconName } from '@/design/components';
import { borderWidth, color, radius, size, space } from '@/design/tokens';
import type { Shop } from '@/domain/types';
import { useShopImage } from '@/features/shop/useShopImage';

/** Distinguishes the route endpoints from the shop pins. */
export function MarkerBadge({ kind }: { kind: 'start' | 'venue' }) {
  const venue = kind === 'venue';
  return (
    <View style={styles.target} collapsable={false}>
      <View style={[styles.badge, venue ? styles.venue : styles.outlined]}>
        <Icon
          name={venue ? 'star' : 'user'}
          size="sm"
          color={venue ? 'surface' : 'text'}
        />
      </View>
    </View>
  );
}

export function ShopMarkerBadge({
  shop,
  icon,
  number,
}: {
  shop: Shop;
  icon: IconName;
  number?: number;
}) {
  const image = useShopImage(shop);
  const sourceKey = image ? JSON.stringify(image.source) : null;
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const photo = failedSource === sourceKey ? null : image;

  return (
    <View style={styles.target} collapsable={false}>
      <View
        testID={photo ? undefined : `shop-marker-icon-${icon}`}
        style={photo ? styles.photo : [styles.badge, styles.shopBadge]}
      >
        {photo ? (
          <Image
            testID="shop-marker-photo"
            source={photo.source}
            accessible={false}
            resizeMode="cover"
            style={styles.photoImage}
            onError={() => setFailedSource(sourceKey)}
          />
        ) : (
          <Icon name={icon} size="sm" />
        )}
        {number === undefined ? null : (
          <View style={[styles.stopNumber, photo && styles.photoNumber]}>
            <Text variant="label" color="onAccent">
              {String(number)}
            </Text>
          </View>
        )}
      </View>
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
  venue: { backgroundColor: color.text, borderColor: color.text },
  outlined: { backgroundColor: color.surface, borderColor: color.borderStrong },
  shopBadge: {
    flexDirection: 'row',
    gap: space.xs,
    borderRadius: size.mapMarker / 2,
    backgroundColor: color.surface,
    borderColor: color.borderStrong,
  },
  photo: {
    width: size.mapMarkerPhotoWidth,
    aspectRatio: size.photoAspect,
    borderRadius: radius.md,
    borderWidth: borderWidth.rule,
    borderColor: color.text,
    backgroundColor: color.surface,
    overflow: 'hidden',
  },
  photoImage: { width: '100%', height: '100%' },
  stopNumber: {
    backgroundColor: color.accent,
    borderRadius: radius.sm,
    minWidth: size.routeNode,
    paddingHorizontal: space.xs,
    alignItems: 'center',
  },
  photoNumber: { position: 'absolute', top: 0, right: 0 },
});
