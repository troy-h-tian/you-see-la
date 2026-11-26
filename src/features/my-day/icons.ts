import { iconNames, type IconName } from '@/design/components';
import type { Interest, InterestId } from '@/domain/types';

/** The Feather icon for an interest, or a plain tag when the data names one the app doesn't ship. */
export function interestIcon(
  interests: readonly Interest[],
  id: InterestId,
): IconName {
  const icon = interests.find((interest) => interest.id === id)?.icon;
  return icon && (iconNames as readonly string[]).includes(icon)
    ? (icon as IconName)
    : 'tag';
}
