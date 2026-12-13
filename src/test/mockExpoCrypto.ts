/// <reference types="node" />
import { webcrypto } from 'node:crypto';

/** Stand-in for expo-crypto backed by Node's CSPRNG. */
export const mockModule = {
  getRandomBytes(byteCount: number): Uint8Array {
    return webcrypto.getRandomValues(new Uint8Array(byteCount));
  },
  async getRandomBytesAsync(byteCount: number): Promise<Uint8Array> {
    return webcrypto.getRandomValues(new Uint8Array(byteCount));
  },
  getRandomValues<T extends ArrayBufferView>(array: T): T {
    webcrypto.getRandomValues(array as unknown as Uint8Array<ArrayBuffer>);
    return array;
  },
  randomUUID(): string {
    return webcrypto.randomUUID();
  },
};
