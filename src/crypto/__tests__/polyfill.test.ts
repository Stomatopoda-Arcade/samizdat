import { webcrypto } from 'node:crypto';

const mockExpoGetRandomValues = jest.fn(<T extends ArrayBufferView>(array: T): T => {
  webcrypto.getRandomValues(array as unknown as Uint8Array<ArrayBuffer>);
  return array;
});

jest.mock('expo-crypto', () => ({
  getRandomValues: (array: ArrayBufferView) => mockExpoGetRandomValues(array),
}));

describe('crypto polyfill', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto');

  beforeEach(() => {
    jest.resetModules();
    mockExpoGetRandomValues.mockClear();
    // Simulate Hermes, which has no Web Crypto.
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
  });

  afterAll(() => {
    if (original) Object.defineProperty(globalThis, 'crypto', original);
  });

  it('installs getRandomValues backed by expo-crypto', () => {
    require('../../polyfills');
    expect(typeof globalThis.crypto.getRandomValues).toBe('function');
  });

  it('lets @noble random helpers draw from expo-crypto', () => {
    require('../../polyfills');
    const { randomBytes } = require('@noble/hashes/utils.js');
    const { ed25519 } = require('@noble/curves/ed25519.js');

    const drawn = () => mockExpoGetRandomValues.mock.calls.length;

    const a: Uint8Array = randomBytes(32);
    expect(drawn()).toBeGreaterThanOrEqual(1);
    const b: Uint8Array = randomBytes(32);
    const before = drawn();
    const key: Uint8Array = ed25519.utils.randomSecretKey();

    expect(a).toHaveLength(32);
    expect(a).not.toEqual(b);
    expect(key).toHaveLength(32);
    expect(drawn()).toBeGreaterThan(before);
  });

  it('keeps an existing implementation', () => {
    const existing = jest.fn();
    Object.defineProperty(globalThis, 'crypto', {
      value: { getRandomValues: existing },
      configurable: true,
    });
    require('../../polyfills');
    expect(globalThis.crypto.getRandomValues).toBe(existing);
  });
});
