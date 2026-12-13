import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

import { encodeCanonical } from '../crypto/encoding';

/** Number of hex characters of the content hash shown in the UI and used in directory names. */
export const SHORT_HASH_LENGTH = 12;

/**
 * The set content hash: `sha256(cbor([[path, sha256(bytes)], ...]))` over `set.json` and every
 * referenced file, sorted by path, in deterministic CBOR. It depends only on the paths and
 * bytes, never on how the zip was compressed or ordered, and ignores unreferenced files.
 * Returned as lowercase hex.
 */
export function contentHash(files: ReadonlyMap<string, Uint8Array>): string {
  // Paths are ASCII (the schema restricts them), so code-unit order is the same everywhere.
  const entries = [...files.keys()]
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((path) => [path, sha256(files.get(path)!)] as const);
  return bytesToHex(sha256(encodeCanonical(entries)));
}

export function shortHash(hash: string): string {
  return hash.slice(0, SHORT_HASH_LENGTH);
}
