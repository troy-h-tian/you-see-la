import type { ShopImage } from '@/design/components';

// The classroom demo's first-party imagery. Shop records and pilot image permissions live separately.
const photos: Readonly<Record<string, ShopImage>> = {
  'all-chill-n11249057132': {
    source: require('../../../assets/guide/all-chill.jpg'),
    credit: 'All Chill',
  },
  'earles-on-crenshaw-n14060252501': {
    source: require('../../../assets/guide/earles.jpg'),
    credit: 'Earle’s on Crenshaw',
  },
  'black-lantern-books-n12875899101': {
    source: require('../../../assets/guide/black-lantern.jpg'),
    credit: 'Black Lantern Books',
  },
};

export function demoShopPhoto(id: string): ShopImage | undefined {
  return photos[id];
}
