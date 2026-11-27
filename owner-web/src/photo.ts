// Photos are made smaller in the browser before upload: at most 1600 px on the long side, as a
// JPEG under the bucket's 1 MB limit. Free-plan storage is 1 GB, so each photo stays small.

export const MAX_SIDE = 1600;
export const MAX_BYTES = 1024 * 1024;
const QUALITIES = [0.85, 0.75, 0.6, 0.45];

export function fitWithin(width: number, height: number, maxSide = MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

export class NotAPhotoError extends Error {}

export async function resizeToJpeg(file: Blob): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new NotAPhotoError(file.type);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new NotAPhotoError(file.type);
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  for (const quality of QUALITIES) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    );
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new NotAPhotoError('too-large');
}
