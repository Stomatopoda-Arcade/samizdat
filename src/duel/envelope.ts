import { sha256 } from '@noble/hashes/sha2.js';
import { base64urlnopad } from '@scure/base';

import { decodeCanonical, encodeCanonical, signingDomain, type CborValue } from '@/crypto/encoding';
import { sign, SIGNATURE_LENGTH, verify } from '@/crypto/sign';

/**
 * The duel QR payload envelope, version 1: `SZ1:` + base64url (no padding) of the
 * deterministic CBOR map `{t: type, v: 1, b: body, s: signature}`. The signature covers
 * `cbor(["samizdat/v1/duel-<type>", body])`, so a signature for one type is never valid as
 * another. This format is read by other players' app versions: never change it in place.
 */

export const PAYLOAD_PREFIX = 'SZ1:';
export const PAYLOAD_VERSION = 1;

export const PAYLOAD_TYPES = ['offer', 'accept', 'result', 'countersign'] as const;
export type PayloadType = (typeof PAYLOAD_TYPES)[number];

export type DuelCodeErrorKind =
  /** Not a Samizdat duel code at all. */
  | 'not-samizdat'
  /** A Samizdat code from a newer app version. */
  | 'newer-version'
  /** The signature does not verify. */
  | 'bad-signature'
  /** Looks like a Samizdat code but can't be decoded, or is the wrong type for this step. */
  | 'malformed'
  /** An offer signed with your own key. */
  | 'self'
  /** An accept, result or countersignature that belongs to another duel or result. */
  | 'wrong-duel'
  /** A result naming the scanning player as the winner. */
  | 'both-claim-win';

const MESSAGES: Record<DuelCodeErrorKind, string> = {
  'not-samizdat': 'This is not a Samizdat duel code.',
  'newer-version': 'This code comes from a newer version of Samizdat. Update the app to use it.',
  'bad-signature': 'This code is invalid: its signature does not check out.',
  malformed: 'This code is damaged or is not the code expected at this step.',
  self: 'You cannot duel yourself.',
  'wrong-duel': 'This code belongs to a different duel.',
  'both-claim-win': 'Both players claim the same outcome. Agree on the result and try again.',
};

/** A rejected duel code, with a message to show the player. */
export class DuelCodeError extends Error {
  override name = 'DuelCodeError';
  constructor(
    readonly kind: DuelCodeErrorKind,
    message: string = MESSAGES[kind],
  ) {
    super(message);
  }
}

export function signingDomainFor(type: PayloadType) {
  return signingDomain(`duel-${type}`);
}

/** A decoded envelope. `bytes` are the exact CBOR bytes carried in the QR code. */
export interface Envelope {
  type: PayloadType;
  body: CborValue;
  signature: Uint8Array;
  bytes: Uint8Array;
}

/** Signs a body and returns the envelope's CBOR bytes. */
export function sealEnvelope(type: PayloadType, body: CborValue, seed: Uint8Array): Uint8Array {
  const signature = sign(seed, signingDomainFor(type), body);
  return encodeCanonical({ t: type, v: PAYLOAD_VERSION, b: body, s: signature });
}

export function envelopeToText(bytes: Uint8Array): string {
  return PAYLOAD_PREFIX + base64urlnopad.encode(bytes);
}

/** Envelope bytes to QR text. */
export function encodeEnvelope(type: PayloadType, body: CborValue, seed: Uint8Array): string {
  return envelopeToText(sealEnvelope(type, body, seed));
}

function isPlainObject(value: unknown): value is Record<string, CborValue> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Uint8Array)
  );
}

/** Parses envelope CBOR bytes, checking structure and version but not the signature. */
export function parseEnvelopeBytes(bytes: Uint8Array): Envelope {
  let value: CborValue;
  try {
    value = decodeCanonical(bytes);
  } catch {
    throw new DuelCodeError('malformed');
  }
  if (!isPlainObject(value)) throw new DuelCodeError('malformed');
  // The version is checked first, so a newer envelope with new fields still asks to update.
  const { v } = value;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) throw new DuelCodeError('malformed');
  if (v > PAYLOAD_VERSION) throw new DuelCodeError('newer-version');
  const { t, b, s } = value;
  if (Object.keys(value).length !== 4 || b === undefined) throw new DuelCodeError('malformed');
  if (typeof t !== 'string' || !(PAYLOAD_TYPES as readonly string[]).includes(t)) {
    throw new DuelCodeError('malformed');
  }
  if (!(s instanceof Uint8Array) || s.length !== SIGNATURE_LENGTH) {
    throw new DuelCodeError('malformed');
  }
  return { type: t as PayloadType, body: b, signature: s, bytes };
}

/**
 * Decodes scanned QR text, checking the prefix, encoding, structure, version and, when given,
 * the expected type. The signature is checked separately with `verifyEnvelope`, because the
 * signer's key is inside some bodies and known from the handshake for others.
 */
export function decodeEnvelope(text: string, expected?: PayloadType): Envelope {
  if (!text.startsWith(PAYLOAD_PREFIX)) {
    // An `SZ2:` or later prefix is a Samizdat code from a newer app.
    if (/^SZ([2-9]|[1-9][0-9]+):/.test(text)) throw new DuelCodeError('newer-version');
    throw new DuelCodeError('not-samizdat');
  }
  let bytes: Uint8Array;
  try {
    bytes = base64urlnopad.decode(text.slice(PAYLOAD_PREFIX.length));
  } catch {
    throw new DuelCodeError('malformed');
  }
  const envelope = parseEnvelopeBytes(bytes);
  if (expected && envelope.type !== expected) throw new DuelCodeError('malformed');
  return envelope;
}

/** Throws `bad-signature` unless the envelope was signed by `publicKey`. */
export function verifyEnvelope(envelope: Envelope, publicKey: Uint8Array): void {
  if (!verify(publicKey, signingDomainFor(envelope.type), envelope.body, envelope.signature)) {
    throw new DuelCodeError('bad-signature');
  }
}

export function hashBytes(bytes: Uint8Array): Uint8Array {
  return sha256(bytes);
}

export function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
