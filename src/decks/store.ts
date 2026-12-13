import { create } from 'zustand';

interface DecksState {
  /** Increases whenever a deck changes, so screens reload. */
  revision: number;
  bump(): void;
}

export const useDecksStore = create<DecksState>((set) => ({
  revision: 0,
  bump: () => set((s) => ({ revision: s.revision + 1 })),
}));
