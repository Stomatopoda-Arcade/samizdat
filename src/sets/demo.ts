import type { Db } from '@/db/types';

import { commitSetImport, prepareSetImport } from './importer';
import { getAppState, getInstalledSet, setAppState } from './repository';
import type { SetStorage } from './storage';

export const DEMO_SET_ID = 'demo.underground-press';
const DEMO_OFFERED_KEY = 'demo_set_offered';

/** Installs (or reinstalls) the bundled demo set through the normal import path. */
export async function installDemoSet(
  db: Db,
  storage: SetStorage,
  loadBytes: () => Promise<Uint8Array>,
): Promise<void> {
  await commitSetImport(db, storage, await prepareSetImport(db, await loadBytes()));
}

/**
 * Installs the demo set the first time the library starts with a Samizdat ID. Once it has
 * been installed it is never added back automatically, so a user who removes it keeps it
 * removed until they reinstall it from the Library.
 */
export async function installDemoOnFirstRun(
  db: Db,
  storage: SetStorage,
  loadBytes: () => Promise<Uint8Array>,
): Promise<boolean> {
  if (await getAppState(db, DEMO_OFFERED_KEY)) return false;
  await installDemoSet(db, storage, loadBytes);
  await setAppState(db, DEMO_OFFERED_KEY, '1');
  return true;
}

export async function isDemoInstalled(db: Db): Promise<boolean> {
  return (await getInstalledSet(db, DEMO_SET_ID)) !== null;
}
