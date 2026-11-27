// The full shop record the data pipeline and the database keep: the public Shop plus the internal
// community boost. The app only ever gets the public shape, from toPublicShop or the public_shops view.
import { z } from 'zod';
import { shopSchema } from '../../../src/data/schema';
import { baseScore } from '../../../src/domain/ranking';
import type { Shop } from '../../../src/domain/types';

export const shopRecordSchema = shopSchema
  .omit({ baseScore: true })
  .extend({ communityBoost: z.number().min(0).max(1) });

export type ShopRecord = z.infer<typeof shopRecordSchema>;

export function toPublicShop(record: ShopRecord): Shop {
  const { communityBoost, ...shop } = record;
  return { ...shop, baseScore: baseScore(shop.tags.length, communityBoost) };
}
