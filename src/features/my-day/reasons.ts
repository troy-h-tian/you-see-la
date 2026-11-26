import type { TFunction } from 'i18next';
import type {
  Interest,
  InterestId,
  LocaleCode,
  ReasonCode,
  Shop,
} from '@/domain/types';
import { localized } from '@/i18n/format';

/** Why a shop suits this visitor: a matched interest and the shop's quality tags. */
export function reasonsFor(
  shop: Shop,
  chosen: readonly InterestId[],
): ReasonCode[] {
  return [
    ...(shop.interests.some((id) => chosen.includes(id))
      ? (['matches-interest'] as const)
      : []),
    ...shop.tags,
  ];
}

/** Reason chips in the visitor's language. Never derived from the score or the boost. */
export function reasonLabels(
  shop: Shop,
  reasons: readonly ReasonCode[],
  chosen: readonly InterestId[],
  interests: readonly Interest[],
  locale: LocaleCode,
  t: TFunction,
): string[] {
  return reasons.map((reason) => {
    switch (reason) {
      case 'matches-interest': {
        const names = interests
          .filter(
            (interest) =>
              chosen.includes(interest.id) &&
              shop.interests.includes(interest.id),
          )
          .map((interest) => localized(interest.name, locale));
        return t('myDay.matches', { interests: names.join(', ') });
      }
      case 'family-owned':
        return t('shop.reasonFamilyOwned');
      case 'novel':
        return t('shop.reasonNovel');
      case 'best-in-town':
        return t('shop.reasonBestInTown');
    }
  });
}
