import type { DependencyList } from 'react';

import type { Db } from '@/db';
import { useLedgerStore } from '@/ledger/store';

import { useDeckData } from '../decks/useDeckData';
import type { LibraryData } from '../library/useLibraryData';

/** Loads ledger data, reloading when an entry is recorded or decks or sets change. */
export function useLedgerData<T>(
  load: (db: Db) => Promise<T>,
  deps: DependencyList,
): LibraryData<T> {
  const revision = useLedgerStore((s) => s.revision);
  return useDeckData(load, [revision, ...deps]);
}
