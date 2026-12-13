import { base64urlnopad } from '@scure/base';

import { encodeCanonical } from '@/crypto/encoding';

import {
  decodeEnvelope,
  DuelCodeError,
  encodeEnvelope,
  PAYLOAD_TYPES,
  sealEnvelope,
  signingDomainFor,
  verifyEnvelope,
} from '../envelope';
import { player } from '@/test/duelFixtures';

function kindOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (e) {
    if (e instanceof DuelCodeError) return e.kind;
    throw e;
  }
  return undefined;
}

describe('payload envelope', () => {
  const alice = player('Alice');

  it.each(PAYLOAD_TYPES)('round-trips a %s payload', (type) => {
    const body = { hello: 'world', n: 7, bytes: new Uint8Array([1, 2, 3]) };
    const text = encodeEnvelope(type, body, alice.seed);
    expect(text.startsWith('SZ1:')).toBe(true);
    expect(text).toMatch(/^SZ1:[A-Za-z0-9_-]+$/);

    const envelope = decodeEnvelope(text, type);
    expect(envelope.type).toBe(type);
    expect(envelope.body).toEqual(body);
    expect(() => verifyEnvelope(envelope, alice.publicKey)).not.toThrow();
  });

  it('uses a separate signing domain per type', () => {
    expect(new Set(PAYLOAD_TYPES.map((t) => signingDomainFor(t))).size).toBe(4);
    expect(signingDomainFor('offer')).toBe('samizdat/v1/duel-offer');
    // A signature for one type does not verify when relabelled as another.
    const offer = decodeEnvelope(encodeEnvelope('offer', { x: 1 }, alice.seed));
    expect(kindOf(() => verifyEnvelope({ ...offer, type: 'accept' }, alice.publicKey))).toBe(
      'bad-signature',
    );
  });

  it('rejects codes that are not Samizdat codes', () => {
    expect(kindOf(() => decodeEnvelope('https://example.com'))).toBe('not-samizdat');
    expect(kindOf(() => decodeEnvelope(''))).toBe('not-samizdat');
  });

  it('asks to update for a newer payload version', () => {
    const bytes = encodeCanonical({ t: 'offer', v: 2, b: {}, s: new Uint8Array(64) });
    expect(kindOf(() => decodeEnvelope(`SZ1:${base64urlnopad.encode(bytes)}`))).toBe(
      'newer-version',
    );
    // Even if a newer envelope adds fields or types this app doesn't know.
    const future = encodeCanonical({ t: 'rematch', v: 3, b: {}, x: 1 });
    expect(kindOf(() => decodeEnvelope(`SZ1:${base64urlnopad.encode(future)}`))).toBe(
      'newer-version',
    );
    expect(kindOf(() => decodeEnvelope('SZ2:AAAA'))).toBe('newer-version');
  });

  it('rejects a bad signature', () => {
    const bob = player('Bob');
    const envelope = decodeEnvelope(encodeEnvelope('result', { a: 1 }, alice.seed));
    expect(kindOf(() => verifyEnvelope(envelope, bob.publicKey))).toBe('bad-signature');

    // Tampering with the body breaks the signature.
    const tampered = sealEnvelope('result', { a: 1 }, alice.seed);
    const decoded = decodeEnvelope(`SZ1:${base64urlnopad.encode(tampered)}`);
    expect(kindOf(() => verifyEnvelope({ ...decoded, body: { a: 2 } }, alice.publicKey))).toBe(
      'bad-signature',
    );
  });

  it('rejects malformed codes', () => {
    const cases = [
      'SZ1:***',
      `SZ1:${base64urlnopad.encode(new Uint8Array([0xff, 0x00]))}`,
      `SZ1:${base64urlnopad.encode(encodeCanonical([1, 2, 3]))}`,
      `SZ1:${base64urlnopad.encode(encodeCanonical({ t: 'offer', v: 1, b: {} }))}`,
      `SZ1:${base64urlnopad.encode(encodeCanonical({ t: 'nope', v: 1, b: {}, s: new Uint8Array(64) }))}`,
      `SZ1:${base64urlnopad.encode(encodeCanonical({ t: 'offer', v: 1, b: {}, s: new Uint8Array(3) }))}`,
      `SZ1:${base64urlnopad.encode(encodeCanonical({ t: 'offer', v: 0, b: {}, s: new Uint8Array(64) }))}`,
    ];
    for (const text of cases) expect(kindOf(() => decodeEnvelope(text))).toBe('malformed');
  });

  it('rejects a payload of the wrong type for the step', () => {
    const text = encodeEnvelope('accept', {}, alice.seed);
    expect(kindOf(() => decodeEnvelope(text, 'offer'))).toBe('malformed');
  });

  it('gives each error a user-facing message', () => {
    expect(new DuelCodeError('not-samizdat').message).toBe('This is not a Samizdat duel code.');
    expect(new DuelCodeError('newer-version').message).toMatch(/Update the app/);
  });
});
