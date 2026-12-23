import type { Suit } from '@/sets/schema';
import type { SetStorage } from '@/sets/storage';

import { findCard, imagePaths, removeCard, updateCard, type DraftContent } from './draft';
import { randomId } from './ids';
import { writeDraftFile } from './storage';
import { useBuilderStore } from './store';

/** What an image is for: one card's art, or the frame of every card in a suit. */
export type ImageTarget = { kind: 'art'; cardId: string } | { kind: 'frame'; suit: Suit };

export function imageAt(content: DraftContent, target: ImageTarget): string | null {
  return target.kind === 'art'
    ? (findCard(content, target.cardId)?.image ?? null)
    : (content.frames[target.suit] ?? null);
}

function withImage(content: DraftContent, target: ImageTarget, path: string | null): DraftContent {
  if (target.kind === 'art') return updateCard(content, target.cardId, { image: path });
  const { [target.suit]: _, ...others } = content.frames;
  return { ...content, frames: path ? { ...others, [target.suit]: path } : others };
}

const NOT_SAVED = "This change couldn't be saved. Nothing was changed.";

/** Deletes a file the saved draft no longer uses. A copied set can use one file twice. */
async function discard(storage: SetStorage, draftId: string, path: string | null) {
  const { draft } = useBuilderStore.getState();
  if (!path || (draft?.id === draftId && imagePaths(draft.content).has(path))) return;
  try {
    await storage.removeFile(draftId, path);
  } catch {
    // Unused files never reach a release, and go when the draft is deleted.
  }
}

/** Sets, replaces or (with null) removes an image of the open draft, and saves it. */
export async function setDraftImage(
  storage: SetStorage,
  target: ImageTarget,
  image: { bytes: Uint8Array; extension: string } | null,
): Promise<void> {
  const { draft, edit, flush } = useBuilderStore.getState();
  if (!draft) return;
  const previous = imageAt(draft.content, target);
  // A new name every time, so a replaced image is never shown from a cache.
  const folder = target.kind === 'art' ? 'art' : 'frames';
  const path = image ? `${folder}/${randomId(12)}.${image.extension}` : null;
  if (image && path) await writeDraftFile(storage, draft.id, path, image.bytes);
  edit((content) => withImage(content, target, path));
  if (!(await flush())) {
    edit((content) => withImage(content, target, previous));
    await discard(storage, draft.id, path);
    throw new Error(NOT_SAVED);
  }
  await discard(storage, draft.id, previous);
}

/** Removes a card of the open draft and its art. */
export async function removeDraftCard(storage: SetStorage, cardId: string): Promise<void> {
  const { draft, edit, flush } = useBuilderStore.getState();
  const image = draft ? imageAt(draft.content, { kind: 'art', cardId }) : null;
  edit((content) => removeCard(content, cardId));
  if (draft && (await flush())) await discard(storage, draft.id, image);
}
