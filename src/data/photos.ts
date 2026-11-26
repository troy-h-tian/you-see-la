// Metro bundles images only through a literal require(), so each shop photo in assets/shops/ is listed here.
// Add a line when docs/DATA.md's photo steps add a file. An unlisted photo shows the placeholder.
import type { ImageSourcePropType } from 'react-native';
import type { Photo } from '../domain/types';

const sources: Record<string, ImageSourcePropType> = {};

export function shopImage(
  photo: Photo | null,
): { source: ImageSourcePropType; credit: string } | null {
  if (!photo) return null;
  const source = sources[photo.asset];
  return source ? { source, credit: photo.credit } : null;
}
