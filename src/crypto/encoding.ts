import { decode, encode, rfc8949EncodeOptions } from 'cborg';

/**
 * Values that can be encoded canonically: the JSON data model plus byte strings.
 * Integers and floats are both JS numbers; whole numbers encode as CBOR integers.
 */
export type CborValue =
  | null
  | boolean
  | number
  | string
  | Uint8Array
  | readonly CborValue[]
  | { readonly [key: string]: CborValue };

function assertEncodable(value: unknown, path: string): asserts value is CborValue {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(`${path}: non-finite number`);
    return;
  }
  if (value instanceof Uint8Array) return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => assertEncodable(item, `${path}[${i}]`));
    return;
  }
  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    for (const [key, item] of Object.entries(value)) assertEncodable(item, `${path}.${key}`);
    return;
  }
  throw new TypeError(`${path}: unsupported value of type ${typeof value}`);
}

/**
 * Deterministic CBOR (RFC 8949 §4.2.1): shortest-form integers, lengths and floats, and map
 * keys sorted by their encoded bytes. The same value always yields the same bytes on any
 * device, whatever the key order of the input objects.
 */
export function encodeCanonical(value: CborValue): Uint8Array {
  assertEncodable(value, '$');
  return encode(value, rfc8949EncodeOptions);
}

/**
 * Decodes CBOR and rejects anything that is not in deterministic form, so a decoded value
 * re-encodes to exactly the bytes that were received.
 */
export function decodeCanonical(bytes: Uint8Array): CborValue {
  const value: unknown = decode(bytes, {
    strict: true,
    rejectDuplicateMapKeys: true,
    allowUndefined: false,
    allowIndefinite: false,
    allowInfinity: false,
    allowNaN: false,
    allowBigInt: false,
  });
  assertEncodable(value, '$');
  const reencoded = encode(value, rfc8949EncodeOptions);
  if (!equalBytes(reencoded, bytes)) {
    throw new Error('CBOR is not in deterministic encoding');
  }
  return value;
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

const DOMAIN_PATTERN = /^samizdat\/v[1-9][0-9]*\/[a-z0-9-]+(\/[a-z0-9-]+)*$/;

/** A signing domain such as `samizdat/v1/duel-handshake`. */
export type SigningDomain = `samizdat/v${number}/${string}`;

export function signingDomain(purpose: string, version = 1): SigningDomain {
  const domain = `samizdat/v${version}/${purpose}` as SigningDomain;
  if (!DOMAIN_PATTERN.test(domain)) throw new Error(`Invalid signing domain: ${domain}`);
  return domain;
}

/**
 * The exact bytes that get signed: `cbor([domain, payload])`. The domain separates purposes,
 * so a signature made for one purpose never verifies for another.
 */
export function signingBytes(domain: SigningDomain, payload: CborValue): Uint8Array {
  if (!DOMAIN_PATTERN.test(domain)) throw new Error(`Invalid signing domain: ${domain}`);
  return encodeCanonical([domain, payload]);
}
