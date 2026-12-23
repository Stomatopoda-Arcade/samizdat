import { create } from 'zustand';

import { cleanUpDraftStorage, getDraftStorage } from '@/builder/storage';
import { getDb } from '@/db';

import { installDemoOnFirstRun, installDemoSet } from './demo';
import { loadDemoSetBytes } from './demoAsset';
import { expoSetStorage } from './expoStorage';
import { commitSetImport, type PreparedSetImport } from './importer';
import { cleanUpSetStorage, removeSet } from './installer';
import type { SetStorage } from './storage';

interface LibraryState {
  /** Increases whenever installed sets change, so screens reload. */
  revision: number;
  /** A problem from the launch-time demo install, shown in the Library. */
  startError: string | null;
  bump(): void;
}

export const useLibraryStore = create<LibraryState>((set) => ({
  revision: 0,
  startError: null,
  bump: () => set((s) => ({ revision: s.revision + 1 })),
}));

export function getSetStorage(): SetStorage {
  return expoSetStorage;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

let started: Promise<void> | null = null;

/**
 * Runs once per launch, after a Samizdat ID exists: deletes leftovers from interrupted
 * installs, installs the demo set on first run, then deletes images left by deleted drafts.
 */
export function startLibrary(): Promise<void> {
  started ??= (async () => {
    try {
      const db = await getDb();
      const storage = getSetStorage();
      await cleanUpSetStorage(db, storage);
      if (await installDemoOnFirstRun(db, storage, loadDemoSetBytes)) {
        useLibraryStore.getState().bump();
      }
    } catch (e) {
      useLibraryStore.setState({ startError: `Couldn't install the demo set: ${message(e)}` });
    }
    try {
      await cleanUpDraftStorage(await getDb(), getDraftStorage());
    } catch {
      // Only unused files are left behind; the next launch tries again.
    }
  })();
  return started;
}

/** For tests: lets the next startLibrary() run again. */
export function resetLibraryStart(): void {
  started = null;
}

export async function installPreparedSet(prepared: PreparedSetImport): Promise<void> {
  await commitSetImport(await getDb(), getSetStorage(), prepared);
  useLibraryStore.getState().bump();
}

export async function removeInstalledSet(setId: string): Promise<void> {
  await removeSet(await getDb(), getSetStorage(), setId);
  useLibraryStore.getState().bump();
}

export async function reinstallDemoSet(): Promise<void> {
  await installDemoSet(await getDb(), getSetStorage(), loadDemoSetBytes);
  useLibraryStore.setState({ startError: null });
  useLibraryStore.getState().bump();
}

export function setFileUri(dir: string, path: string | undefined): string | undefined {
  return path ? getSetStorage().fileUri(dir, path) : undefined;
}
