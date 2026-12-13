import { useEffect, useState, type DependencyList } from 'react';

import { getDb, type Db } from '@/db';
import { useLibraryStore } from '@/sets/library';

export type LibraryData<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: string };

/** Loads library data, and reloads it whenever installed sets change. */
export function useLibraryData<T>(
  load: (db: Db) => Promise<T>,
  deps: DependencyList,
): LibraryData<T> {
  const revision = useLibraryStore((s) => s.revision);
  const [state, setState] = useState<LibraryData<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    getDb()
      .then(load)
      .then(
        (data) => active && setState({ status: 'ready', data }),
        (e: unknown) =>
          active &&
          setState({ status: 'error', error: e instanceof Error ? e.message : String(e) }),
      );
    return () => {
      active = false;
    };
    // `load` is recreated each render; callers list what it depends on in `deps`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision, ...deps]);

  return state;
}
