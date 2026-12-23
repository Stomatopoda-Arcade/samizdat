import type { Db } from '@/db/types';
import { expoFolderStorage } from '@/sets/expoFolderStorage';
import type { SetStorage } from '@/sets/storage';

import { deleteDraftRow } from './repository';

const draftStorage = expoFolderStorage('drafts');

/** Where draft images live. Separate from installed sets, whose cleanup would delete them. */
export function getDraftStorage(): SetStorage {
  return draftStorage;
}

/** Writes a file of a draft, creating the draft's directory with its first one. */
export async function writeDraftFile(
  storage: SetStorage,
  draftId: string,
  path: string,
  bytes: Uint8Array,
): Promise<void> {
  if (!(await storage.exists(draftId))) await storage.createDir(draftId);
  await storage.writeFile(draftId, path, bytes);
}

/** Deletes a draft and its images. A released set stays installed. */
export async function deleteDraft(db: Db, storage: SetStorage, id: string): Promise<void> {
  await deleteDraftRow(db, id);
  try {
    await storage.remove(id);
  } catch {
    // Left for the launch-time cleanup.
  }
}

/** Deletes image directories no draft uses, left by an interrupted copy or deletion. */
export async function cleanUpDraftStorage(db: Db, storage: SetStorage): Promise<void> {
  const rows = await db.getAllAsync<{ id: string }>('SELECT id FROM set_drafts');
  const keep = new Set(rows.map((row) => row.id));
  for (const dir of await storage.list()) if (!keep.has(dir)) await storage.remove(dir);
}
