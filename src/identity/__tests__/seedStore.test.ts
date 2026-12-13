import * as memory from '@/test/memorySecureStore';

import { deleteSeed, readSeed, saveSeed } from '../seedStore';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);

const seed = Uint8Array.from({ length: 32 }, (_, i) => i);

describe('seedStore', () => {
  beforeEach(() => memory.reset());

  it('returns null when no seed is stored', async () => {
    await expect(readSeed()).resolves.toBeNull();
  });

  it('saves and reads back the same seed', async () => {
    await saveSeed(seed);
    await expect(readSeed()).resolves.toEqual(seed);
  });

  it('deletes the seed', async () => {
    await saveSeed(seed);
    await deleteSeed();
    await expect(readSeed()).resolves.toBeNull();
  });

  it('uses device-only keychain accessibility for every call', async () => {
    await saveSeed(seed);
    await readSeed();
    await deleteSeed();
    expect(memory.calls).toHaveLength(3);
    for (const call of memory.calls) {
      expect(call.options).toEqual({ keychainAccessible: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY' });
    }
  });

  it('rejects seeds of the wrong length', async () => {
    await expect(saveSeed(new Uint8Array(31))).rejects.toThrow('32 bytes');
    expect(memory.store.size).toBe(0);
  });
});
