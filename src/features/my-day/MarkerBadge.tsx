import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Icon, Text, type IconName } from '@/design/components';
import { borderWidth, color, radius, size, space } from '@/design/tokens';
import type { Shop } from '@/domain/types';
import { useShopImage } from '@/features/shop/useShopImage';

/** Standard map symbols, also used in the legend and when a shop has no photo. */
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

export function ShopMarkerBadge({
  shop,
  number,
}: {
  shop: Shop;
  number?: number;
}) {
  const image = useShopImage(shop);
  const asset = shop.photo?.asset ?? shop.id;
  const [failedAsset, setFailedAsset] = useState<string | null>(null);

  if (!image || failedAsset === asset) {
    return number === undefined ? (
      <MarkerBadge mapTarget kind="suggestion" />
    ) : (
      <MarkerBadge mapTarget kind="stop" number={number} />
    );
  }

  return (
    <View style={styles.target} collapsable={false}>
      <View style={styles.photo}>
        <Image
          testID="shop-marker-photo"
          source={image.source}
          accessible={false}
          resizeMode="cover"
          style={styles.photoImage}
          onError={() => setFailedAsset(asset)}
        />
        {number === undefined ? null : (
          <View style={[styles.filled, styles.photoNumber]}>
            <Text variant="label" color="onAccent">
              {String(number)}
            </Text>
          </View>
        )}
      </View>
    </View>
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
  photoNumber: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: size.routeNode,
    paddingHorizontal: space.xs,
    alignItems: 'center',
  },
});
