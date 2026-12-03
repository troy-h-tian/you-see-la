import { useTranslation } from 'react-i18next';
import type { ShopImage } from '@/design/components';
import { shopImage } from '@/data/photos';
import { isDemoBuild } from '@/features/demo/flag';
import { demoShopPhoto } from '@/features/demo/shopPhotos';
import type { Shop } from '@/domain/types';

/** The shop's photo with its credit in the active language, or null for the placeholder. */
export function useShopImage(
  shop: Pick<Shop, 'id' | 'photo'> | null,
): ShopImage | null {
  const { t } = useTranslation();
  if (!shop) return null;
  const image =
    shopImage(shop.photo) ?? (isDemoBuild ? demoShopPhoto(shop.id) : undefined);
  return image
    ? { ...image, credit: t('shop.photoCredit', { credit: image.credit }) }
    : null;
}
