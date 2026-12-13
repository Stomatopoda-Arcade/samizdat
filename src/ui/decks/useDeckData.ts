import type { DependencyList } from 'react';

import type { Db } from '@/db';
import { useDecksStore } from '@/decks/store';

import { useLibraryData, type LibraryData } from '../library/useLibraryData';

/** Loads deck data, and reloads it whenever decks or installed sets change. */
export function useDeckData<T>(load: (db: Db) => Promise<T>, deps: DependencyList): LibraryData<T> {
  const revision = useDecksStore((s) => s.revision);
  return useLibraryData(load, [revision, ...deps]);
}
