// Metro bundles images only through a literal require(), so each shop photo in assets/shops/ is listed here.
// Add a line when docs/DATA.md's photo steps add a file. An unlisted photo shows the placeholder.
// A photo an owner sent through their link, once the team approves it, is "storage:<bucket>/<path>"
// in our Supabase project's public storage.
import type { ImageSourcePropType } from 'react-native';
import type { Photo } from '../domain/types';
import { supabaseConfig } from './supabase';

const sources: Record<string, ImageSourcePropType> = {};

const STORAGE_PREFIX = 'storage:';

function storageSource(asset: string): ImageSourcePropType | null {
  const config = supabaseConfig();
  const path = asset.slice(STORAGE_PREFIX.length);
  if (!config || !/^[a-z0-9-]+\/[0-9a-f]{64}\/[0-9a-f-]{36}\.jpg$/.test(path))
    return null;
  return { uri: `${config.url}/storage/v1/object/public/${path}` };
}

export function shopImage(
  photo: Photo | null,
): { source: ImageSourcePropType; credit: string } | null {
  if (!photo) return null;
  const source = photo.asset.startsWith(STORAGE_PREFIX)
    ? storageSource(photo.asset)
    : sources[photo.asset];
  return source ? { source, credit: photo.credit } : null;
}
