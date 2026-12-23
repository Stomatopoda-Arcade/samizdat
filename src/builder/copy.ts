import type { Db } from '@/db/types';
import { DEMO_SET_ID } from '@/sets/demo';
import { getInstalledSet } from '@/sets/repository';
import { LIMITS } from '@/sets/schema';
import type { SetStorage } from '@/sets/storage';

import { contentFromSet, imagePaths, type Draft, type DraftContent } from './draft';
import { newNamedId } from './ids';
import { buildDraft, getDraftForSet, insertDraft } from './repository';
import { writeDraftFile } from './storage';

export interface CopyStorages {
  sets: SetStorage;
  drafts: SetStorage;
}

/** The app upgrades the bundled demo set by itself, so nobody else can release over it. */
export const canContinueSet = (setId: string) => setId !== DEMO_SET_ID;

async function copySet(
  db: Db,
  { sets, drafts }: CopyStorages,
  setId: string,
  change: (content: DraftContent) => DraftContent,
  continues: boolean,
): Promise<Draft> {
  const installed = await getInstalledSet(db, setId);
  if (!installed) throw new Error('This set is not installed.');
  const released = continues ? { version: installed.version, hash: installed.contentHash } : null;
  const draft = buildDraft(change(contentFromSet(installed)), released);
  try {
    for (const path of imagePaths(draft.content)) {
      const bytes = await sets.readFile(installed.dir, path);
      if (!bytes) throw new Error(`The image "${path}" is missing from the installed set.`);
      await writeDraftFile(drafts, draft.id, path, bytes);
    }
    return await insertDraft(db, draft);
  } catch (error) {
    // Anything this can't remove is deleted at the next launch.
    await drafts.remove(draft.id).catch(() => {});
    throw error;
  }
}

/** Continues an installed set as its next version, or opens the draft that already does. */
export async function startNewRelease(
  db: Db,
  storages: CopyStorages,
  setId: string,
): Promise<Draft> {
  if (!canContinueSet(setId)) throw new Error('The demo set can only be copied as a new set.');
  const existing = await getDraftForSet(db, setId);
  return existing ?? copySet(db, storages, setId, (content) => content, true);
}

/** Copies an installed set into a separate set with its own id, adding the user as an author. */
export async function startNewSet(
  db: Db,
  storages: CopyStorages,
  setId: string,
  name: string,
  author: string,
): Promise<Draft> {
  const change = (content: DraftContent): DraftContent => ({
    ...content,
    setId: newNamedId('set', name),
    name: name.trim(),
    authors:
      !author || content.authors.includes(author) || content.authors.length >= LIMITS.authors
        ? content.authors
        : [...content.authors, author],
  });
  return copySet(db, storages, setId, change, false);
}
