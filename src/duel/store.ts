import { create } from 'zustand';

import { getDb } from '@/db';

import { loadDuel, type ActiveDuel } from './machine';

interface DuelStoreState {
  status: 'loading' | 'ready' | 'error';
  duel: ActiveDuel | null;
  error: string | null;
  /** A one-off message for the idle Duel tab, such as which result was just recorded. */
  notice: string | null;
  load(): Promise<void>;
  setDuel(duel: ActiveDuel | null): void;
  setNotice(notice: string | null): void;
}

/** The active duel, mirrored from the `active_duel` table. */
export const useDuelStore = create<DuelStoreState>((set) => ({
  status: 'loading',
  duel: null,
  error: null,
  notice: null,
  async load() {
    try {
      set({ status: 'ready', duel: await loadDuel(await getDb()), error: null });
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
  },
  setDuel(duel) {
    set({ status: 'ready', duel, error: null });
  },
  setNotice(notice) {
    set({ notice });
  },
}));
