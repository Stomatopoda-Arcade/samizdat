import { zipSync, type Zippable } from 'fflate';

import { ARCHIVE_LIMITS, readSetArchive, unsafeName, type LoadedSet } from './archive';
import { sniffImage } from './image';
import { MANIFEST_PATH, type SetManifest } from './schema';
import { parseManifestText, referencedImagesOf, validateManifest, type SetIssue } from './validate';

export type PackResult =
  | {
      ok: true;
      zip: Uint8Array;
      contentHash: string;
      files: string[];
      manifest: SetManifest;
      /** The set as read back from the zip, ready to install. */
      loaded: LoadedSet;
    }
  | { ok: false; issues: SetIssue[] };

// A fixed timestamp keeps the zip byte-for-byte reproducible. (DOS dates start in 1980.)
const FIXED_MTIME = new Date(1980, 0, 1, 0, 0, 0);

/**
 * Validates a set folder and packs it into a reproducible zip: `set.json` plus referenced
 * files only, sorted by path, maximum compression and fixed timestamps. Uses the same schema,
 * checks and content hash as the app; the zip is read back with the app's importer so a set
 * that packs cleanly always imports cleanly. Throws for files that aren't sets at all. On
 * success, `manifest` is the validated manifest with defaults filled in, as the app sees it.
 *
 * `readFile` returns a file's bytes by its path inside the folder, or null if it is missing.
 * `storeImages` skips compressing images, which are compressed already: much faster on a phone,
 * for a slightly larger zip with the same content hash.
 */
export function packSet(
  readFile: (path: string) => Uint8Array | null,
  { storeImages = false }: { storeImages?: boolean } = {},
): PackResult {
  const manifestBytes = readFile(MANIFEST_PATH);
  if (!manifestBytes) {
    return { ok: false, issues: [{ path: MANIFEST_PATH, message: 'is missing' }] };
  }
  const raw = parseManifestText(new TextDecoder('utf-8').decode(manifestBytes));
  const result = validateManifest(raw);
  const issues: SetIssue[] = result.ok ? [] : [...result.issues];
  const files = new Map<string, Uint8Array>([[MANIFEST_PATH, manifestBytes]]);

  for (const ref of referencedImagesOf(raw)) {
    if (files.has(ref.path) || unsafeName(ref.path)) continue; // The schema reports bad paths.
    const issue = (message: string) => issues.push({ path: ref.field, card: ref.card, message });
    const bytes = readFile(ref.path);
    if (!bytes) issue(`the image "${ref.path}" does not exist`);
    else if (bytes.length > ARCHIVE_LIMITS.imageBytes) {
      issue(`the image "${ref.path}" is larger than 5 MiB`);
    } else if (!sniffImage(bytes)) issue(`the file "${ref.path}" is not a PNG, JPEG or WebP image`);
    else files.set(ref.path, bytes);
  }
  if (issues.length > 0) return { ok: false, issues };

  const paths = [...files.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const zippable: Zippable = {};
  for (const path of paths) {
    const level = storeImages && path !== MANIFEST_PATH ? 0 : 9;
    zippable[path] = [files.get(path)!, { level, mtime: FIXED_MTIME }];
  }
  const zip = zipSync(zippable);

  const loaded = readSetArchive(zip);
  return {
    ok: true,
    zip,
    contentHash: loaded.contentHash,
    files: paths,
    manifest: loaded.manifest,
    loaded,
  };
}
