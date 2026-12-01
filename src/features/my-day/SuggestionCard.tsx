import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  Icon,
  PhotoOrPlaceholder,
  Text,
} from '@/design/components';
import { color, largeFontScale, size, space } from '@/design/tokens';
import type { Interest, RecommendedStop } from '@/domain/types';
import { selectInterests, selectLocale, useAppStore } from '@/state/store';
import { interestIcon } from './icons';
import { ReasonLine } from './ReasonLine';
import { reasonLabels } from './reasons';
import { useShopImage } from '@/features/shop/useShopImage';

export function SuggestionCard({
  stop,
  interests,
  featured,
  onAdd,
  onOpen,
}: {
  stop: RecommendedStop;
  interests: readonly Interest[];
  featured: boolean;
  onAdd: () => void;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= largeFontScale;
  const locale = useAppStore(selectLocale);
  const chosen = useAppStore(selectInterests);
  const { shop } = stop;
  const image = useShopImage(shop);
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('myDay.openShop', { shop: shop.name })}
        onPress={onOpen}
        style={({ pressed }) => [
          styles.name,
          stacked && styles.stacked,
          pressed && styles.pressed,
        ]}
      >
        <View style={stacked ? styles.photoFull : styles.photoThumb}>
          <PhotoOrPlaceholder
            image={image}
            icon={interestIcon(interests, shop.category)}
            accessibilityLabel={shop.name}
          />
        </View>
        <View style={styles.details}>
          <View style={styles.grow}>
            <Text variant="title">{shop.name}</Text>
            <Text variant="body" color="textMuted">
              {shop.neighborhood}
            </Text>
          </View>
          <Icon name="chevron-right" color="textMuted" />
        </View>
      </Pressable>
      <ReasonLine
        labels={reasonLabels(shop, stop.reasons, chosen, interests, locale, t)}
      />
      <View style={[styles.row, styles.bottom, stacked && styles.stacked]}>
        <View style={styles.grow}>
          <Text variant="body">
            {t('myDay.detour', { count: stop.detourMinutes })}
          </Text>
          {shop.hours === null ? (
            <Text variant="caption" color="textMuted">
              {t('shop.hoursUnknown')}
            </Text>
          ) : null}
        </View>
        <Button
          variant={featured ? 'primary' : 'secondary'}
          icon="plus"
          label={t('myDay.addStop')}
          accessibilityLabel={t('myDay.addStopNamed', { shop: shop.name })}
          onPress={onAdd}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.lg },
  bottom: { alignItems: 'center' },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  name: {
    minHeight: size.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  details: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xs,
  },
  grow: { flex: 1, gap: space.xs },
  pressed: { backgroundColor: color.surfacePressed },
  photoThumb: { width: '24%' },
  photoFull: { width: '100%' },
});
