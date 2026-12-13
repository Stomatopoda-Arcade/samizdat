import { hex } from '@scure/base';

import {
  decodeCanonical,
  encodeCanonical,
  signingBytes,
  signingDomain,
  type CborValue,
} from '../encoding';

describe('encodeCanonical', () => {
  it('produces the same bytes whatever the map key order', () => {
    const a = encodeCanonical({ b: 1, a: { y: [1, 2], x: 'x' }, aa: true });
    const b = encodeCanonical({ aa: true, a: { x: 'x', y: [1, 2] }, b: 1 });
    expect(hex.encode(a)).toBe(hex.encode(b));
  });

  it('sorts keys bytewise (RFC 8949 §4.2.1) and uses shortest forms', () => {
    // {"a": 2, "b": 1, "aa": 3}: single-byte keys sort before two-byte keys.
    expect(hex.encode(encodeCanonical({ aa: 3, b: 1, a: 2 }))).toBe('a361610261620162616103');
    expect(hex.encode(encodeCanonical(1.5))).toBe('f93e00');
    expect(hex.encode(encodeCanonical(23))).toBe('17');
    expect(hex.encode(encodeCanonical(24))).toBe('1818');
  });

  it('encodes byte strings natively', () => {
    expect(hex.encode(encodeCanonical(new Uint8Array([1, 2, 3])))).toBe('43010203');
  });

  it.each([
    ['undefined', { a: undefined }],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['Date', new Date(0)],
    ['Map', new Map()],
  ])('rejects %s', (_, value) => {
    expect(() => encodeCanonical(value as unknown as CborValue)).toThrow(TypeError);
  });
});

describe('decodeCanonical', () => {
  it('round trips values', () => {
    const value = { name: 'Ada', key: new Uint8Array([9, 8]), n: -5, list: [null, false, 0.5] };
    expect(decodeCanonical(encodeCanonical(value))).toEqual(value);
  });

  it('rejects non-shortest integers', () => {
    expect(() => decodeCanonical(Uint8Array.from([0x18, 0x01]))).toThrow();
  });

  it('rejects duplicate map keys', () => {
    expect(() => decodeCanonical(hex.decode('a2616101616102'))).toThrow();
  });

  it('rejects unsorted map keys', () => {
    // {"b": 1, "a": 2}
    expect(() => decodeCanonical(hex.decode('a2616201616102'))).toThrow('deterministic');
  });
});

describe('signingBytes', () => {
  const payload = { duel: 'abc', round: 1 };

  it('is cbor([domain, payload])', () => {
    const domain = signingDomain('test');
    expect(signingBytes(domain, payload)).toEqual(encodeCanonical([domain, payload]));
    expect(decodeCanonical(signingBytes(domain, payload))).toEqual(['samizdat/v1/test', payload]);
  });

  it('differs between domains for the same payload', () => {
    const a = signingBytes(signingDomain('duel-handshake'), payload);
    const b = signingBytes(signingDomain('match-record'), payload);
    expect(hex.encode(a)).not.toBe(hex.encode(b));
  });

  it('does not depend on payload key order', () => {
    const domain = signingDomain('test');
    expect(signingBytes(domain, { round: 1, duel: 'abc' })).toEqual(signingBytes(domain, payload));
  });

  it('rejects malformed domains', () => {
    expect(() => signingDomain('Bad Purpose')).toThrow('Invalid signing domain');
    expect(() => signingBytes('other/v1/x' as never, payload)).toThrow('Invalid signing domain');
  });
});
