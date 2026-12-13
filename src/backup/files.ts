import { getDocumentAsync } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { Platform } from 'react-native';

import { NotABackupError } from './errors';
import { BACKUP_FILE_EXTENSION } from './format';

const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

function backupFileName(now: Date): string {
  const date = now.toISOString().slice(0, 10);
  return `samizdat-${date}${BACKUP_FILE_EXTENSION}`;
}

/**
 * Writes the backup to the cache directory, hands it to the system share/save sheet, then
 * deletes the temporary file. The app never uploads it anywhere.
 */
export async function shareBackupFile(fileText: string, now = new Date()): Promise<void> {
  const file = new File(Paths.cache, backupFileName(now));
  try {
    if (file.exists) file.delete();
    file.create();
    await file.write(fileText);
    await shareAsync(file.uri, {
      dialogTitle: 'Save your Samizdat backup',
      // On iOS a MIME type would append another extension; the file name already has one.
      ...(Platform.OS === 'android' ? { mimeType: 'application/octet-stream' } : {}),
    });
  } finally {
    if (file.exists) file.delete();
  }
}

/** Lets the user pick a backup file and returns its text, or null if they cancelled. */
export async function pickBackupFile(): Promise<string | null> {
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  // A backup holds an identity and later the ledger: far below this. Refuse anything huge
  // before reading it into memory.
  if (asset.size !== undefined && asset.size > MAX_BACKUP_BYTES) throw new NotABackupError();
  const file = new File(asset.uri);
  try {
    return await file.text();
  } finally {
    // Only remove the picker's cache copy, never a file outside the app's cache.
    if (file.uri.startsWith(Paths.cache.uri) && file.exists) file.delete();
  }
}
