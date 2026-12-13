import { create } from 'zustand';

import { getDb } from '@/db';

import {
  createIdentity,
  loadIdentity,
  markBackupExported,
  renameIdentity,
  type Identity,
} from './service';

type Status = 'loading' | 'ready' | 'error';

interface IdentityState {
  status: Status;
  identity: Identity | null;
  loadError: string | null;
  load(): Promise<void>;
  create(displayName: string): Promise<void>;
  rename(displayName: string): Promise<void>;
  markBackupExported(): Promise<void>;
  /** Sets the identity after a backup import. */
  setIdentity(identity: Identity): void;
}

/** In-memory identity state. The root layout gates navigation on `identity`. */
export const useIdentityStore = create<IdentityState>((set) => ({
  status: 'loading',
  identity: null,
  loadError: null,
  async load() {
    set({ status: 'loading', loadError: null });
    try {
      const identity = await loadIdentity(await getDb());
      set({ status: 'ready', identity });
    } catch (error) {
      set({ status: 'error', loadError: error instanceof Error ? error.message : String(error) });
    }
  },
  async create(displayName) {
    const identity = await createIdentity(await getDb(), displayName);
    set({ identity });
  },
  async rename(displayName) {
    const identity = await renameIdentity(await getDb(), displayName);
    set({ identity });
  },
  async markBackupExported() {
    const db = await getDb();
    await markBackupExported(db);
    set({ identity: await loadIdentity(db) });
  },
  setIdentity(identity) {
    set({ identity });
  },
}));
