import { Inflate } from 'fflate';

import { contentHash } from './hash';
import { sniffImage } from './image';
import { MANIFEST_PATH, type SetManifest } from './schema';
import {
  NotASetError,
  parseManifestText,
  referencedImagesOf,
  SetValidationError,
  validateManifest,
  type SetIssue,
} from './validate';

const MiB = 1024 * 1024;

export const ARCHIVE_LIMITS = {
  archiveBytes: 50 * MiB,
  entries: 500,
  totalUncompressedBytes: 100 * MiB,
  imageBytes: 5 * MiB,
  manifestBytes: 5 * MiB,
} as const;

/** Thrown when an archive is unsafe or unreadable. Nothing has been written when it is thrown. */
export class UnsafeArchiveError extends Error {
  override name = 'UnsafeArchiveError';
}

/** A fully validated set, read into memory and ready to install. */
export interface LoadedSet {
  manifest: SetManifest;
  /** `set.json` plus every referenced file, by archive path. */
  files: ReadonlyMap<string, Uint8Array>;
  contentHash: string;
}

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const EOCD_MIN_LENGTH = 22;
const MAX_COMMENT_LENGTH = 0xffff;
const STORED = 0;
const DEFLATED = 8;
const UNIX_HOST = 3;
const S_IFMT = 0o170000;
const S_IFLNK = 0o120000;
const FLAG_ENCRYPTED = 0x1;
const FLAG_UTF8 = 0x800;
// Inflate in small slices so a single push can't produce an unbounded amount of output.
const INFLATE_CHUNK = 1024;

const latin1 = (bytes: Uint8Array) => String.fromCharCode(...bytes);
const utf8 = new TextDecoder('utf-8');

function view(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function findEndOfCentralDirectory(bytes: Uint8Array, dv: DataView): number {
  const stop = Math.max(0, bytes.length - EOCD_MIN_LENGTH - MAX_COMMENT_LENGTH);
  for (let i = bytes.length - EOCD_MIN_LENGTH; i >= stop; i--) {
    if (dv.getUint32(i, true) === EOCD_SIGNATURE) return i;
  }
  throw new NotASetError('This file is not a zip archive.');
}

/** Rejects names that are absolute, contain `..` segments, or use backslashes or drive letters. */
export function unsafeName(name: string): string | null {
  if (name.length === 0) return 'has an empty name';
  if (name.includes('\0')) return 'has a name with a null character';
  if (name.startsWith('/') || name.startsWith('\\') || /^[A-Za-z]:/.test(name)) {
    return 'is an absolute path';
  }
  if (name.split(/[\\/]/).some((segment) => segment === '..')) return 'contains a ".." segment';
  if (name.includes('\\')) return 'uses "\\" in its path';
  return null;
}

/**
 * Reads and checks the central directory before any data is decompressed: entry count, path
 * safety, links, encryption, ZIP64 and declared sizes.
 */
function readCentralDirectory(bytes: Uint8Array): ZipEntry[] {
  const dv = view(bytes);
  const eocd = findEndOfCentralDirectory(bytes, dv);
  const count = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOffset = dv.getUint32(eocd + 16, true);
  if (count === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new UnsafeArchiveError('This archive uses ZIP64, which Samizdat sets do not support.');
  }
  if (count > ARCHIVE_LIMITS.entries) {
    throw new UnsafeArchiveError(
      `This archive has ${count} entries; a set can have at most ${ARCHIVE_LIMITS.entries}.`,
    );
  }
  if (cdOffset + cdSize > eocd) throw new UnsafeArchiveError('This archive is damaged.');

  const entries: ZipEntry[] = [];
  const names = new Set<string>();
  let declaredTotal = 0;
  let p = cdOffset;
  for (let i = 0; i < count; i++) {
    if (p + 46 > eocd || dv.getUint32(p, true) !== CENTRAL_SIGNATURE) {
      throw new UnsafeArchiveError('This archive is damaged.');
    }
    const madeBy = dv.getUint16(p + 4, true);
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const compressedSize = dv.getUint32(p + 20, true);
    const uncompressedSize = dv.getUint32(p + 24, true);
    const nameLength = dv.getUint16(p + 28, true);
    const extraLength = dv.getUint16(p + 30, true);
    const commentLength = dv.getUint16(p + 32, true);
    const externalAttributes = dv.getUint32(p + 38, true);
    const localHeaderOffset = dv.getUint32(p + 42, true);
    const nameBytes = bytes.subarray(p + 46, p + 46 + nameLength);
    const name = flags & FLAG_UTF8 ? utf8.decode(nameBytes) : latin1(nameBytes);
    p += 46 + nameLength + extraLength + commentLength;

    const problem = unsafeName(name);
    if (problem) throw new UnsafeArchiveError(`The archive entry "${name}" ${problem}.`);
    if (madeBy >>> 8 === UNIX_HOST && ((externalAttributes >>> 16) & S_IFMT) === S_IFLNK) {
      throw new UnsafeArchiveError(`The archive entry "${name}" is a link.`);
    }
    if (
      compressedSize === 0xffffffff ||
      uncompressedSize === 0xffffffff ||
      localHeaderOffset === 0xffffffff
    ) {
      throw new UnsafeArchiveError('This archive uses ZIP64, which Samizdat sets do not support.');
    }
    if (names.has(name)) {
      throw new UnsafeArchiveError(`The archive contains "${name}" more than once.`);
    }
    names.add(name);
    if (flags & FLAG_ENCRYPTED) {
      throw new UnsafeArchiveError(`The archive entry "${name}" is encrypted.`);
    }
    declaredTotal += uncompressedSize;
    if (declaredTotal > ARCHIVE_LIMITS.totalUncompressedBytes) {
      throw new UnsafeArchiveError(
        'This archive expands to more than 100 MiB, the largest a set can be.',
      );
    }
    entries.push({ name, method, compressedSize, uncompressedSize, localHeaderOffset });
  }
  return entries;
}

/** Tracks the running decompressed total across every entry inflated from one archive. */
class Budget {
  used = 0;
  take(n: number): void {
    this.used += n;
    if (this.used > ARCHIVE_LIMITS.totalUncompressedBytes) {
      throw new UnsafeArchiveError(
        'This archive expands to more than 100 MiB, the largest a set can be.',
      );
    }
  }
}

/**
 * Decompresses one entry. The output is capped at its declared size and the archive-wide
 * budget while inflating, because declared sizes can lie.
 */
function extract(bytes: Uint8Array, entry: ZipEntry, budget: Budget): Uint8Array {
  const dv = view(bytes);
  const h = entry.localHeaderOffset;
  if (h + 30 > bytes.length || dv.getUint32(h, true) !== LOCAL_SIGNATURE) {
    throw new UnsafeArchiveError('This archive is damaged.');
  }
  const start = h + 30 + dv.getUint16(h + 26, true) + dv.getUint16(h + 28, true);
  const end = start + entry.compressedSize;
  if (end > bytes.length) throw new UnsafeArchiveError('This archive is damaged.');
  const data = bytes.subarray(start, end);

  const lied = () =>
    new UnsafeArchiveError(`The archive entry "${entry.name}" is larger than it declares.`);

  if (entry.method === STORED) {
    if (entry.compressedSize !== entry.uncompressedSize) throw lied();
    budget.take(data.length);
    return data.slice();
  }
  if (entry.method !== DEFLATED) {
    throw new UnsafeArchiveError(
      `The archive entry "${entry.name}" uses an unsupported compression method.`,
    );
  }

  const out = new Uint8Array(entry.uncompressedSize);
  let written = 0;
  let finished = false;
  const inflater = new Inflate((chunk, final) => {
    if (written + chunk.length > out.length) throw lied();
    budget.take(chunk.length);
    out.set(chunk, written);
    written += chunk.length;
    if (final) finished = true;
  });
  try {
    for (let i = 0; i < data.length; i += INFLATE_CHUNK) {
      const last = i + INFLATE_CHUNK >= data.length;
      inflater.push(data.subarray(i, i + INFLATE_CHUNK), last);
    }
    if (data.length === 0) inflater.push(new Uint8Array(0), true);
  } catch (error) {
    if (error instanceof UnsafeArchiveError) throw error;
    throw new UnsafeArchiveError(`The archive entry "${entry.name}" is damaged.`);
  }
  if (!finished || written !== out.length) {
    throw new UnsafeArchiveError(`The archive entry "${entry.name}" is damaged.`);
  }
  return out;
}

/**
 * Reads a set from zip bytes entirely in memory: checks the archive's structure and limits,
 * decompresses only `set.json` and the files it references, validates everything and computes
 * the content hash. Throws NotASetError, UnsupportedSetFormatError, UnsafeArchiveError or
 * SetValidationError (with every issue found). Nothing is written anywhere.
 */
export function readSetArchive(bytes: Uint8Array): LoadedSet {
  if (bytes.length > ARCHIVE_LIMITS.archiveBytes) {
    throw new UnsafeArchiveError('This file is larger than 50 MiB, the largest a set can be.');
  }
  const entries = readCentralDirectory(bytes);
  const byName = new Map(entries.map((e) => [e.name, e]));
  const budget = new Budget();

  const manifestEntry = byName.get(MANIFEST_PATH);
  if (!manifestEntry) {
    throw new NotASetError('This file is not a Samizdat set: it has no set.json at its root.');
  }
  if (manifestEntry.uncompressedSize > ARCHIVE_LIMITS.manifestBytes) {
    throw new UnsafeArchiveError('set.json is larger than 5 MiB.');
  }
  const manifestBytes = extract(bytes, manifestEntry, budget);
  const raw = parseManifestText(utf8.decode(manifestBytes));
  const result = validateManifest(raw);

  const issues: SetIssue[] = result.ok ? [] : [...result.issues];
  const files = new Map<string, Uint8Array>([[MANIFEST_PATH, manifestBytes]]);

  // Check images even when other fields failed, so every problem is reported at once.
  for (const ref of referencedImagesOf(raw)) {
    const issue = (message: string) => issues.push({ path: ref.field, card: ref.card, message });
    const entry = byName.get(ref.path);
    if (!entry) {
      issue(`the image "${ref.path}" is not in the archive`);
      continue;
    }
    if (files.has(ref.path)) continue; // Referenced more than once; already checked.
    if (entry.uncompressedSize > ARCHIVE_LIMITS.imageBytes) {
      issue(`the image "${ref.path}" is larger than 5 MiB`);
      continue;
    }
    const data = extract(bytes, entry, budget);
    if (!sniffImage(data)) {
      issue(`the file "${ref.path}" is not a PNG, JPEG or WebP image`);
      continue;
    }
    files.set(ref.path, data);
  }

  if (issues.length > 0 || !result.ok) throw new SetValidationError(issues);
  return { manifest: result.manifest, files, contentHash: contentHash(files) };
}
