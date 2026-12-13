import { base64 } from '@scure/base';
import * as SecureStore from 'expo-secure-store';

import { SEED_LENGTH } from '@/crypto/sign';

/** Secure-store key for the 32-byte Ed25519 seed. The seed is never logged, shown or written elsewhere. */
const SEED_KEY = 'samizdat.identity.seed.v1';

// THIS_DEVICE_ONLY keeps the seed out of iCloud and device-transfer backups; the encrypted
// Samizdat backup is the only way it leaves the device.
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

function assertSeed(seed: Uint8Array): void {
  if (seed.length !== SEED_LENGTH) {
    throw new Error(`Seed must be ${SEED_LENGTH} bytes`);
  }
}

export async function saveSeed(seed: Uint8Array): Promise<void> {
  assertSeed(seed);
  await SecureStore.setItemAsync(SEED_KEY, base64.encode(seed), OPTIONS);
}

export async function readSeed(): Promise<Uint8Array | null> {
  const stored = await SecureStore.getItemAsync(SEED_KEY, OPTIONS);
  if (stored === null) return null;
  const seed = base64.decode(stored);
  assertSeed(seed);
  return seed;
}

export async function deleteSeed(): Promise<void> {
  await SecureStore.deleteItemAsync(SEED_KEY, OPTIONS);
}
