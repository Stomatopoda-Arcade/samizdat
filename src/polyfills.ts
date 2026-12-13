import { getRandomValues } from 'expo-crypto';

/**
 * Installs `globalThis.crypto.getRandomValues` backed by expo-crypto (the platform CSPRNG).
 * The @noble libraries draw their randomness from it, so this must run before they are used:
 * it is imported first from the root entry (index.ts).
 */
export function installCryptoPolyfill(): void {
  const g = globalThis as { crypto?: Partial<Crypto> };
  if (typeof g.crypto?.getRandomValues === 'function') return;
  const crypto: Partial<Crypto> = g.crypto ?? {};
  crypto.getRandomValues = getRandomValues as Crypto['getRandomValues'];
  if (!g.crypto) {
    Object.defineProperty(globalThis, 'crypto', { value: crypto, configurable: true });
  }
}

installCryptoPolyfill();
