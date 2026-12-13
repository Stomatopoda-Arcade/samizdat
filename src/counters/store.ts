import { create } from 'zustand';

import { getDb } from '@/db';
import type { Suit } from '@/sets/schema';

import { resetCounters, stepLeader, stepSuit, type CounterState, type SuitStat } from './model';
import { loadCounters, saveCounters } from './repository';

interface CountersStoreState {
  status: 'loading' | 'ready' | 'error';
  counters: CounterState;
  error: string | null;
  load(): Promise<void>;
  stepSuit(suit: Suit, stat: SuitStat, delta: number): void;
  stepLeader(delta: number): void;
  reset(): void;
  /** Resolves once every queued save has finished. */
  flush(): Promise<void>;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * The play counters, mirrored from the `counters` table. Changes show at once, and saves run one
 * after another in tap order, so the last tap is what ends up stored.
 */
export const useCountersStore = create<CountersStoreState>((set, get) => {
  let saves: Promise<void> = Promise.resolve();

  function apply(next: CounterState) {
    if (next === get().counters) return;
    set({ counters: next });
    saves = saves.then(async () => {
      try {
        await saveCounters(await getDb(), next);
        set({ error: null });
      } catch (e) {
        set({ error: `Couldn't save the counters: ${message(e)}` });
      }
    });
  }

  return {
    status: 'loading',
    counters: resetCounters(),
    error: null,
    async load() {
      // Wait for pending saves so a reload can't show an older value.
      await saves;
      try {
        set({ status: 'ready', counters: await loadCounters(await getDb()), error: null });
      } catch (e) {
        set({ status: 'error', error: message(e) });
      }
    },
    stepSuit(suit, stat, delta) {
      apply(stepSuit(get().counters, suit, stat, delta));
    },
    stepLeader(delta) {
      apply(stepLeader(get().counters, delta));
    },
    reset() {
      apply(resetCounters());
    },
    flush() {
      return saves;
    },
  };
});
