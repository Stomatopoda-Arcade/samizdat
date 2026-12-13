import { hex } from '@scure/base';

import { fingerprint } from '../fingerprint';
import { publicKeyFromSeed } from '../sign';

describe('fingerprint', () => {
  // Expected values computed independently (Node crypto SHA-256 + hand-written RFC 4648 base32).
  it.each([
    ['d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a', 'EH7D-DX5B-KSRG-CYTL'],
    ['3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c', 'HH3R-HUFG-IQST-6BCS'],
  ])('maps key %s to a fixed fingerprint', (key, expected) => {
    expect(fingerprint(hex.decode(key))).toBe(expected);
  });

  it('has the XXXX-XXXX-XXXX-XXXX shape in the base32 alphabet', () => {
    const fp = fingerprint(publicKeyFromSeed(new Uint8Array(32).fill(7)));
    expect(fp).toMatch(/^[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}-[A-Z2-7]{4}$/);
  });

  it('differs for different keys', () => {
    const a = fingerprint(publicKeyFromSeed(new Uint8Array(32).fill(1)));
    const b = fingerprint(publicKeyFromSeed(new Uint8Array(32).fill(2)));
    expect(a).not.toBe(b);
  });

  it('rejects keys of the wrong length', () => {
    expect(() => fingerprint(new Uint8Array(31))).toThrow('32 bytes');
  });
});
