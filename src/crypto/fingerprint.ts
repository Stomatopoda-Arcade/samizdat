import { sha256 } from '@noble/hashes/sha2.js';
import { base32 } from '@scure/base';

import { PUBLIC_KEY_LENGTH } from './sign';

const FINGERPRINT_BYTES = 10; // 80 bits -> exactly 16 base32 characters, no padding.

/**
 * Human-comparable fingerprint of a public key: SHA-256, first 10 bytes, RFC 4648 base32,
 * grouped as `XXXX-XXXX-XXXX-XXXX`. Depends on the public key alone.
 */
export function fingerprint(publicKey: Uint8Array): string {
  if (publicKey.length !== PUBLIC_KEY_LENGTH) {
    throw new Error(`Public key must be ${PUBLIC_KEY_LENGTH} bytes`);
  }
  const encoded = base32.encode(sha256(publicKey).subarray(0, FINGERPRINT_BYTES));
  return encoded.match(/.{4}/g)!.join('-');
}
