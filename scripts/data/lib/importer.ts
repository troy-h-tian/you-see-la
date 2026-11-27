// Pure conversion of candidate rows into shop records. Throws one Error listing every bad row.
import type { Shop } from '../../../src/domain/types';
import { parseHoursText } from './hours';
import { shopRecordSchema, type ShopRecord } from './record';

export function importShops(
  rows: readonly Record<string, string>[],
  options: { knownInterests: ReadonlySet<string>; reviewedOn: string },
): ShopRecord[] {
  const problems: string[] = [];
  const shops: ShopRecord[] = [];
  rows.forEach((row, index) => {
    if ((row.keep ?? '').trim().toLowerCase() !== 'y') return;
    const line = index + 2;
    const where = (field: string) =>
      `row ${line} (${row.id || row.name || 'no id'}), ${field}`;
    let hours: Shop['hours'] = null;
    if (row.hours?.trim()) {
      try {
        hours = parseHoursText(row.hours);
      } catch (error) {
        problems.push(`${where('hours')}: ${(error as Error).message}`);
        return;
      }
    }
    const interests = (row.interests ?? '')
      .split('|')
      .map((item) => item.trim())
      .filter(Boolean);
    const unknown = interests.filter((id) => !options.knownInterests.has(id));
    if (unknown.length > 0)
      problems.push(
        `${where('interests')}: unknown interest ${unknown.join(', ')}`,
      );
    const price = row.price_level?.trim() ? Number(row.price_level) : null;
    const candidate = {
      id: row.id,
      name: row.name,
      neighborhood: row.neighborhood,
      address: row.address,
      location: { lat: Number(row.lat), lng: Number(row.lng) },
      category: row.category,
      interests,
      tags: (row.tags ?? '')
        .split('|')
        .map((item) => item.trim())
        .filter(Boolean),
      priceLevel: price,
      hours,
      ownersPick: null,
      languagesSpoken: (row.languages ?? '')
        .split('|')
        .map((item) => item.trim())
        .filter(Boolean),
      website: row.website?.trim() || null,
      photo: null,
      communityBoost: row.boost?.trim() ? Number(row.boost) : 0,
      source: {
        ...(row.osm_id ? { osmId: row.osm_id } : {}),
        ...(row.lacity_account ? { lacityAccount: row.lacity_account } : {}),
        retrievedOn: row.retrieved_on,
      },
      reviewed: { by: 'auto-pipeline', on: options.reviewedOn },
    };
    const parsed = shopRecordSchema.safeParse(candidate);
    if (!parsed.success) {
      for (const issue of parsed.error.issues)
        problems.push(
          `${where(issue.path.join('.') || 'row')}: ${issue.message}`,
        );
      return;
    }
    shops.push(parsed.data);
  });
  if (problems.length > 0)
    throw new Error(
      `Import stopped; nothing was written.\n${problems.join('\n')}`,
    );
  return shops;
}
