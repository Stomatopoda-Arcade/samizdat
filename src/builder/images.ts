import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

import { ARCHIVE_LIMITS } from '@/sets/archive';
import { sniffImage } from '@/sets/image';

export type ImageSource = 'photos' | 'files';
export type ImageKind = 'art' | 'frame';

/** The longest side images are stored at, in pixels: what a card needs, and no more. */
export const MAX_SIDE: Record<ImageKind, number> = { art: 1200, frame: 1050 };
const QUALITY = 0.85;

/** Deletes a temporary copy, never a file outside the app's cache. */
function deleteTemporary(uri: string) {
  try {
    const file = new File(uri);
    if (uri.startsWith(Paths.cache.uri) && file.exists) file.delete();
  } catch {
    // The system clears the cache.
  }
}

async function pickUri(source: ImageSource): Promise<string | null> {
  // No editing step, no EXIF, and photos kept only in iCloud aren't downloaded: the app is offline.
  const result =
    source === 'photos'
      ? await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 })
      : await getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

/**
 * Decodes an image and saves its pixels as a WebP no larger than cards need. Metadata such as
 * where a photo was taken is left behind, and transparency is kept.
 */
async function reencode(uri: string, kind: ImageKind): Promise<Uint8Array> {
  const max = MAX_SIDE[kind];
  let image = await ImageManipulator.manipulate(uri, {
    maxWidth: max,
    maxHeight: max,
  }).renderAsync();
  if (Math.max(image.width, image.height) > max) {
    const size =
      image.width >= image.height ? { width: max, height: null } : { width: null, height: max };
    image = await ImageManipulator.manipulate(image).resize(size).renderAsync();
  }
  const saved = await image.saveAsync({ format: SaveFormat.WEBP, compress: QUALITY });
  try {
    return await new File(saved.uri).bytes();
  } finally {
    deleteTemporary(saved.uri);
  }
}

/**
 * Lets the author choose an image and returns it ready to store in a draft, or null if they
 * cancelled. The original is never changed or kept.
 */
export async function chooseImage(
  source: ImageSource,
  kind: ImageKind,
): Promise<{ bytes: Uint8Array; extension: string } | null> {
  const uri = await pickUri(source);
  if (!uri) return null;
  let bytes: Uint8Array;
  try {
    bytes = await reencode(uri, kind);
  } catch {
    throw new Error("This file couldn't be read as an image. Choose a different one.");
  } finally {
    deleteTemporary(uri);
  }
  const type = sniffImage(bytes);
  if (!type) throw new Error("This image couldn't be converted. Choose a different one.");
  if (bytes.length > ARCHIVE_LIMITS.imageBytes) {
    throw new Error('This image is larger than 5 MiB, the most a set allows.');
  }
  return { bytes, extension: type === 'jpeg' ? 'jpg' : type };
}
