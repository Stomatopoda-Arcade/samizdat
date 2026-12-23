import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

const TYPES = {
  zip: { mimeType: 'application/zip', UTI: 'public.zip-archive' },
  pdf: { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' },
} as const;

/** Such as `Harbour-Nights-1.0.0.zip`. Letters of any script are kept. */
export function releaseFileName(name: string, version: string, type: keyof typeof TYPES): string {
  const safe = name
    .replace(/[\\/:*?"<>|%#\u0000-\u001f]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/^\.+/, '');
  return `${safe || 'set'}-${version}.${type}`;
}

/** Hands a file to the system share sheet, then deletes the temporary copy. Nothing is uploaded. */
export async function shareReleaseFile(
  bytes: Uint8Array,
  name: string,
  version: string,
  type: keyof typeof TYPES,
): Promise<void> {
  const file = new File(Paths.cache, releaseFileName(name, version, type));
  try {
    if (file.exists) file.delete();
    file.create();
    await file.write(bytes);
    await shareAsync(file.uri, { dialogTitle: `Share ${name}`, ...TYPES[type] });
  } finally {
    if (file.exists) file.delete();
  }
}
