import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  Chip,
  ListRow,
  PhotoOrPlaceholder,
  Text,
} from '@/design/components';
import { space } from '@/design/tokens';
import { shopImage } from '@/data/photos';
import type { Interest, RecommendedStop } from '@/domain/types';
import { selectInterests, selectLocale, useAppStore } from '@/state/store';
import { interestIcon } from './icons';
import { reasonLabels } from './reasons';

export function SuggestionCard({
  stop,
  interests,
  onAdd,
  onOpen,
}: {
  stop: RecommendedStop;
  interests: readonly Interest[];
  onAdd: () => void;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const locale = useAppStore(selectLocale);
  const chosen = useAppStore(selectInterests);
  const { shop } = stop;
  return (
    <Card>
      <PhotoOrPlaceholder
        image={shopImage(shop.photo)}
        icon={interestIcon(interests, shop.category)}
        accessibilityLabel={shop.name}
      />
      <ListRow
        title={shop.name}
        subtitle={shop.neighborhood}
        onPress={onOpen}
        accessibilityLabel={t('myDay.openShop', { shop: shop.name })}
      />
      <View style={styles.chips}>
        {reasonLabels(shop, stop.reasons, chosen, interests, locale, t).map(
          (label) => (
            <Chip key={label} label={label} />
          ),
        )}
      </View>
      <Text variant="body">
        {t('myDay.detour', { count: stop.detourMinutes })}
      </Text>
      {shop.hours === null ? (
        <Text variant="caption" color="textMuted">
          {t('shop.hoursUnknown')}
        </Text>
      ) : null}
      <Button
        variant="secondary"
        icon="plus"
        label={t('myDay.addStop')}
        accessibilityLabel={t('myDay.addStopNamed', { shop: shop.name })}
        onPress={onAdd}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
