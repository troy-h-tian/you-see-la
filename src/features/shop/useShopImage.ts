import { useTranslation } from 'react-i18next';
import type { ShopImage } from '@/design/components';
import { shopImage } from '@/data/photos';
import type { Shop } from '@/domain/types';

/** The shop's photo with its credit in the active language, or null for the placeholder. */
export function useShopImage(photo: Shop['photo']): ShopImage | null {
  const { t } = useTranslation();
  const image = shopImage(photo);
  return image
    ? { ...image, credit: t('shop.photoCredit', { credit: image.credit }) }
    : null;
}
