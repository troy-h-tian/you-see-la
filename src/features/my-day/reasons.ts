import type { TFunction } from 'i18next';
import type {
  Interest,
  InterestId,
  LocaleCode,
  RecommendedStop,
} from '@/domain/types';
import { localized } from '@/i18n/format';

/** Reason chips for a recommendation, in the visitor's language. Never derived from the score or the boost. */
export function reasonLabels(
  stop: RecommendedStop,
  chosen: readonly InterestId[],
  interests: readonly Interest[],
  locale: LocaleCode,
  t: TFunction,
): string[] {
  return stop.reasons.map((reason) => {
    switch (reason) {
      case 'matches-interest': {
        const names = interests
          .filter(
            (interest) =>
              chosen.includes(interest.id) &&
              stop.shop.interests.includes(interest.id),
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
