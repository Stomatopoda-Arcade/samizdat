import { bytesToHex, randomBytes } from '@noble/hashes/utils.js';

import type { Db } from '@/db/types';

import type { LoadedSet } from './archive';
import { shortHash } from './hash';
import {
  deleteSetRows,
  getInstalledSet,
  referencedDirs,
  writeSetRows,
  type InstalledSet,
} from './repository';
import type { SetStorage } from './storage';

const STAGING_PREFIX = '.staging-';

export function setDirName(setId: string, hash: string): string {
  return `${setId}@${shortHash(hash)}`;
}

async function bestEffort(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch {
    // Left for the launch-time cleanup.
  }
}

/**
 * Installs a validated set, replacing any installed version of the same set id. All or
 * nothing: until the database commits, the previous version's rows and files are untouched.
 *
 *   1. Write every file to `.staging-<random>/`.
 *   2. Rename it to `<setId>@<hash12>/`. The name is new for new content, so this never
 *      overwrites the live version's files.
 *   3. In one transaction, replace the set's rows and point them at the new directory.
 *   4. Delete the previous version's directory.
 *
 * A failure in steps 1–3 removes what was written and rethrows. A failure in step 4 leaves an
 * unreferenced directory, which `cleanUpSetStorage` deletes on the next launch.
 */
export async function installSet(
  db: Db,
  storage: SetStorage,
  set: LoadedSet,
  options: { now?: number } = {},
): Promise<InstalledSet> {
  const setId = set.manifest.id;
  const finalDir = setDirName(setId, set.contentHash);
  const staging = `${STAGING_PREFIX}${bytesToHex(randomBytes(8))}`;

  try {
    await storage.createDir(staging);
    for (const [path, bytes] of set.files) await storage.writeFile(staging, path, bytes);

    if (await storage.exists(finalDir)) {
      if ((await referencedDirs(db)).has(finalDir)) {
        throw new Error(`${finalDir} is already installed`);
      }
      await storage.remove(finalDir); // Left over from an interrupted install.
    }
    await storage.rename(staging, finalDir);
  } catch (error) {
    await bestEffort(() => storage.remove(staging));
    throw error;
  }

  let previous: InstalledSet | null = null;
  try {
    await db.withTransactionAsync(async () => {
      previous = await getInstalledSet(db, setId);
      await writeSetRows(db, set, finalDir, options.now ?? Date.now());
    });
  } catch (error) {
    await bestEffort(() => storage.remove(finalDir));
    throw error;
  }

  const old = previous as InstalledSet | null;
  if (old && old.dir !== finalDir) await bestEffort(() => storage.remove(old.dir));

  const installed = await getInstalledSet(db, setId);
  if (!installed) throw new Error(`${setId} was not installed`);
  return installed;
}

/** Removes an installed set's rows, its universe if now empty, and its files. */
export async function removeSet(db: Db, storage: SetStorage, setId: string): Promise<void> {
  let removed: InstalledSet | null = null;
  await db.withTransactionAsync(async () => {
    removed = await deleteSetRows(db, setId);
  });
  const dir = (removed as InstalledSet | null)?.dir;
  if (dir) await bestEffort(() => storage.remove(dir));
}

/**
 * Deletes leftovers from interrupted installs and removals: staging directories and any
 * directory no installed set references. Run once at launch.
 */
export async function cleanUpSetStorage(db: Db, storage: SetStorage): Promise<string[]> {
  const keep = await referencedDirs(db);
  const removed: string[] = [];
  for (const dir of await storage.list()) {
    if (keep.has(dir)) continue;
    await bestEffort(async () => {
      await storage.remove(dir);
      removed.push(dir);
    });
  }
  return removed;
}
