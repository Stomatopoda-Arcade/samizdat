import { hex } from '@scure/base';

import { signingDomain } from '../encoding';
import { keyPairFromSeed, publicKeyFromSeed, sign, signBytes, verify, verifyBytes } from '../sign';

// RFC 8032 §7.1, test vectors 1 and 2.
const RFC8032 = [
  {
    seed: '9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60',
    publicKey: 'd75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a',
    message: '',
    signature:
      'e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b',
  },
  {
    seed: '4ccd089b28ff96da9db6c346ec114e0f5b8a319f35aba624da8cf6ed4fb8a6fb',
    publicKey: '3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c',
    message: '72',
    signature:
      '92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00',
  },
];

const seedA = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
const seedB = Uint8Array.from({ length: 32 }, (_, i) => 255 - i);
const domain = signingDomain('test');
const payload = { duel: 'abc', winner: new Uint8Array([1, 2, 3]), round: 3 };

describe('Ed25519', () => {
  it.each(RFC8032)('matches RFC 8032 vector (message "$message")', (vector) => {
    const seed = hex.decode(vector.seed);
    const message = hex.decode(vector.message);

    expect(hex.encode(publicKeyFromSeed(seed))).toBe(vector.publicKey);
    expect(hex.encode(signBytes(seed, message))).toBe(vector.signature);
    expect(verifyBytes(hex.decode(vector.publicKey), message, hex.decode(vector.signature))).toBe(
      true,
    );
  });

  it('round trips a domain-separated signature', () => {
    const { publicKey } = keyPairFromSeed(seedA);
    const signature = sign(seedA, domain, payload);
    expect(verify(publicKey, domain, payload, signature)).toBe(true);
  });

  it('verifies regardless of payload key order', () => {
    const { publicKey } = keyPairFromSeed(seedA);
    const signature = sign(seedA, domain, payload);
    const reordered = { round: 3, winner: new Uint8Array([1, 2, 3]), duel: 'abc' };
    expect(verify(publicKey, domain, reordered, signature)).toBe(true);
  });

  it('fails for a tampered payload', () => {
    const { publicKey } = keyPairFromSeed(seedA);
    const signature = sign(seedA, domain, payload);
    expect(verify(publicKey, domain, { ...payload, round: 4 }, signature)).toBe(false);
    expect(
      verify(publicKey, domain, { ...payload, winner: new Uint8Array([1, 2, 4]) }, signature),
    ).toBe(false);
  });

  it('fails for a tampered signature', () => {
    const { publicKey } = keyPairFromSeed(seedA);
    const signature = sign(seedA, domain, payload);
    signature[0] ^= 1;
    expect(verify(publicKey, domain, payload, signature)).toBe(false);
  });

  it('fails with the wrong public key', () => {
    const signature = sign(seedA, domain, payload);
    expect(verify(publicKeyFromSeed(seedB), domain, payload, signature)).toBe(false);
  });

  it('fails under a different domain', () => {
    const { publicKey } = keyPairFromSeed(seedA);
    const signature = sign(seedA, domain, payload);
    expect(verify(publicKey, signingDomain('other'), payload, signature)).toBe(false);
  });

  it('returns false for malformed keys and signatures instead of throwing', () => {
    const { publicKey } = keyPairFromSeed(seedA);
    const signature = sign(seedA, domain, payload);
    expect(verify(new Uint8Array(31), domain, payload, signature)).toBe(false);
    expect(verify(publicKey, domain, payload, new Uint8Array(10))).toBe(false);
    expect(verify(new Uint8Array(32).fill(0xff), domain, payload, signature)).toBe(false);
  });

  it('rejects seeds of the wrong length', () => {
    expect(() => publicKeyFromSeed(new Uint8Array(16))).toThrow('32 bytes');
  });
});
