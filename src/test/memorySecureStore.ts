/**
 * In-memory stand-in for expo-secure-store. Use with:
 *   jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
 */
export const store = new Map<string, string>();

export const calls: { method: string; key: string; options: unknown }[] = [];

/** Set to make the next setItemAsync call fail. */
export const failures = { nextSet: null as Error | null };

export function reset(): void {
  store.clear();
  calls.length = 0;
  failures.nextSet = null;
}

export const mockModule = {
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
  async setItemAsync(key: string, value: string, options?: unknown) {
    calls.push({ method: 'set', key, options });
    if (failures.nextSet) {
      const error = failures.nextSet;
      failures.nextSet = null;
      throw error;
    }
    store.set(key, value);
  },
  async getItemAsync(key: string, options?: unknown) {
    calls.push({ method: 'get', key, options });
    return store.get(key) ?? null;
  },
  async deleteItemAsync(key: string, options?: unknown) {
    calls.push({ method: 'delete', key, options });
    store.delete(key);
  },
};
