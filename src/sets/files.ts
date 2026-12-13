import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';

import { ARCHIVE_LIMITS, UnsafeArchiveError } from './archive';

const TOO_LARGE = 'This file is larger than 50 MiB, the largest a set can be.';

/**
 * Lets the user pick a set zip from device storage (including files received by AirDrop,
 * Nearby Share or a messaging app) and returns its bytes, or null if they cancelled.
 */
export async function pickSetFile(): Promise<Uint8Array | null> {
  // Any type: some file providers label zips as generic data. Validation rejects non-sets.
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  const file = new File(asset.uri);
  try {
    // Refuse oversized files before reading them into memory.
    const size = asset.size ?? file.size;
    if (size > ARCHIVE_LIMITS.archiveBytes) throw new UnsafeArchiveError(TOO_LARGE);
    return await file.bytes();
  } finally {
    // Only remove the picker's cache copy, never a file outside the app's cache.
    if (file.uri.startsWith(Paths.cache.uri) && file.exists) file.delete();
  }
}
