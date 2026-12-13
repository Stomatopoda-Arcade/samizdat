import { create } from 'zustand';

interface LedgerState {
  /** Increases whenever an entry is recorded, so screens reload. */
  revision: number;
  bump(): void;
}

export const useLedgerStore = create<LedgerState>((set) => ({
  revision: 0,
  bump: () => set((s) => ({ revision: s.revision + 1 })),
}));
