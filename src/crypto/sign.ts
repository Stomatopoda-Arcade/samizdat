import { ed25519 } from '@noble/curves/ed25519.js';

import { signingBytes, type CborValue, type SigningDomain } from './encoding';

export const SEED_LENGTH = 32;
export const PUBLIC_KEY_LENGTH = 32;
export const SIGNATURE_LENGTH = 64;

export interface KeyPair {
  /** The 32-byte Ed25519 seed (RFC 8032 secret key). Never log, display or persist it. */
  seed: Uint8Array;
  publicKey: Uint8Array;
}

function assertLength(bytes: Uint8Array, length: number, name: string): void {
  if (!(bytes instanceof Uint8Array) || bytes.length !== length) {
    throw new Error(`${name} must be ${length} bytes`);
  }
}

export function publicKeyFromSeed(seed: Uint8Array): Uint8Array {
  assertLength(seed, SEED_LENGTH, 'Seed');
  return ed25519.getPublicKey(seed);
}

export function keyPairFromSeed(seed: Uint8Array): KeyPair {
  return { seed, publicKey: publicKeyFromSeed(seed) };
}

/** Signs raw message bytes. Prefer `sign`, which adds domain separation. */
export function signBytes(seed: Uint8Array, message: Uint8Array): Uint8Array {
  assertLength(seed, SEED_LENGTH, 'Seed');
  return ed25519.sign(message, seed);
}

/** Verifies a signature over raw message bytes. Malformed input verifies as false. */
export function verifyBytes(
  publicKey: Uint8Array,
  message: Uint8Array,
  signature: Uint8Array,
): boolean {
  if (publicKey.length !== PUBLIC_KEY_LENGTH || signature.length !== SIGNATURE_LENGTH) {
    return false;
  }
  try {
    return ed25519.verify(signature, message, publicKey);
  } catch {
    return false;
  }
}

/** Signs `payload` for `domain` over its canonical encoding `cbor([domain, payload])`. */
export function sign(seed: Uint8Array, domain: SigningDomain, payload: CborValue): Uint8Array {
  return signBytes(seed, signingBytes(domain, payload));
}

export function verify(
  publicKey: Uint8Array,
  domain: SigningDomain,
  payload: CborValue,
  signature: Uint8Array,
): boolean {
  return verifyBytes(publicKey, signingBytes(domain, payload), signature);
}
