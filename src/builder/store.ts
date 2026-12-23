import { create } from 'zustand';

import { getDb } from '@/db';

import type { Draft, DraftContent } from './draft';
import { getDraft, saveContent } from './repository';

export const SAVE_DELAY_MS = 500;

interface BuilderState {
  /** Increases whenever the list of drafts or a saved draft changes, so screens reload. */
  revision: number;
  /** The draft being edited, including edits not saved yet. */
  draft: Draft | null;
  /** Why the latest edit isn't saved, if it isn't. */
  saveError: string | null;
  bump(): void;
  /** Loads a draft for editing, saving the previous one first. Returns whether it exists. */
  open(id: string): Promise<boolean>;
  /** Changes the open draft and saves it shortly after. */
  edit(change: (content: DraftContent) => DraftContent): void;
  /** Saves any unsaved edit now. Returns false if it couldn't be saved. */
  flush(): Promise<boolean>;
  /** Reloads the open draft after something other than `edit` changed it, such as a release. */
  reload(): Promise<void>;
  /** Forgets the open draft and its unsaved edits. Call before deleting it. */
  close(): Promise<void>;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

let timer: ReturnType<typeof setTimeout> | null = null;
let dirty = false;
let saving: Promise<void> | null = null;

function stopTimer() {
  if (timer) clearTimeout(timer);
  timer = null;
}

export const useBuilderStore = create<BuilderState>((set, get) => {
  /** One write of the open draft. Never runs twice at once: `flush` waits for the previous one. */
  async function save(draft: Draft): Promise<void> {
    dirty = false;
    try {
      await saveContent(await getDb(), draft.id, draft.content);
      set((s) => ({ saveError: null, revision: s.revision + 1 }));
    } catch (e) {
      dirty = true;
      set({ saveError: `Your latest changes aren't saved: ${message(e)}` });
    }
  }

  return {
    revision: 0,
    draft: null,
    saveError: null,
    bump: () => set((s) => ({ revision: s.revision + 1 })),
    async open(id) {
      if (get().draft?.id === id) return true;
      if (!(await get().flush())) return false;
      const draft = await getDraft(await getDb(), id);
      set({ draft, saveError: null });
      return draft !== null;
    },
    edit(change) {
      const { draft } = get();
      if (!draft) return;
      const content = change(draft.content);
      if (content === draft.content) return;
      set({ draft: { ...draft, content } });
      dirty = true;
      stopTimer();
      timer = setTimeout(() => void get().flush(), SAVE_DELAY_MS);
    },
    async flush() {
      stopTimer();
      while (saving) await saving;
      const { draft } = get();
      if (!dirty || !draft) return true;
      saving = save(draft).finally(() => {
        saving = null;
      });
      await saving;
      return get().saveError === null;
    },
    async reload() {
      const { draft } = get();
      if (!draft || !(await get().flush())) return;
      set({ draft: await getDraft(await getDb(), draft.id) });
    },
    async close() {
      stopTimer();
      dirty = false;
      while (saving) await saving;
      dirty = false;
      set({ draft: null, saveError: null });
    },
  };
});
