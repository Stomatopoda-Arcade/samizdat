import { readyContent } from '@/test/draftFixtures';
import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';
import { PNG_BYTES, WEBP_BYTES } from '@/test/setFixtures';

import { removeDraftCard, setDraftImage } from '../draftImages';
import type { Draft } from '../draft';
import * as repository from '../repository';
import { SAVE_DELAY_MS, useBuilderStore } from '../store';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);
const mockDb: { current: TestDb | null } = { current: null };
jest.mock('@/db', () => ({ getDb: async () => mockDb.current }));

let draft: Draft;
let save: jest.SpyInstance;
const store = () => useBuilderStore.getState();
const rename = (name: string) => store().edit((c) => ({ ...c, name }));
const saved = async () => (await repository.getDraft(mockDb.current!, draft.id))!.content;

beforeEach(async () => {
  jest.useFakeTimers();
  mockDb.current = await openMigratedDb();
  draft = await repository.insertDraft(mockDb.current, repository.buildDraft(readyContent()));
  await store().close();
  await store().open(draft.id);
  save = jest.spyOn(repository, 'saveContent');
});
afterEach(async () => {
  save.mockRestore();
  await store().close();
  jest.useRealTimers();
  mockDb.current?.close();
});

describe('saving', () => {
  it('saves quick edits once, after a pause', async () => {
    rename('A');
    rename('AB');
    expect(store().draft?.content.name).toBe('AB');
    expect(save).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(save).toHaveBeenCalledTimes(1);
    expect((await saved()).name).toBe('AB');
  });

  it('saves at once when flushed, and does nothing when nothing changed', async () => {
    rename('A');
    expect(await store().flush()).toBe(true);
    expect((await saved()).name).toBe('A');
    await store().flush();
    await jest.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('never runs two saves at once, and ends with the latest edit', async () => {
    let running = 0;
    let most = 0;
    save.mockImplementation(async (...args: Parameters<typeof repository.saveContent>) => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, 100));
      running--;
      await mockDb.current!.runAsync(
        'UPDATE set_drafts SET draft_json = ? WHERE id = ?',
        JSON.stringify(args[2]),
        args[1],
      );
    });
    rename('A');
    const first = store().flush();
    rename('B');
    const second = store().flush();
    await jest.advanceTimersByTimeAsync(1000);
    await Promise.all([first, second]);
    expect(most).toBe(1);
    expect((await saved()).name).toBe('B');
  });

  it('reports a failed save, keeps the edit and tries again on the next one', async () => {
    save.mockRejectedValueOnce(new Error('disk full'));
    rename('A');
    expect(await store().flush()).toBe(false);
    expect(store().saveError).toContain('disk full');
    expect(store().draft?.content.name).toBe('A');
    rename('AB');
    expect(await store().flush()).toBe(true);
    expect(store().saveError).toBeNull();
    expect((await saved()).name).toBe('AB');
  });

  it('saves the open draft before opening another', async () => {
    const other = await repository.insertDraft(
      mockDb.current!,
      repository.buildDraft(readyContent('Other')),
    );
    rename('A');
    expect(await store().open(other.id)).toBe(true);
    expect((await saved()).name).toBe('A');
    expect(await store().open('missing')).toBe(false);
  });
});

describe('images', () => {
  const png = { bytes: PNG_BYTES, extension: 'png' };
  const webp = { bytes: WEBP_BYTES, extension: 'webp' };
  const files = (s: MemorySetStorage) => [...(s.dirs.get(draft.id)?.keys() ?? [])];

  it('sets, replaces and removes art and frames, deleting old files', async () => {
    const storage = new MemorySetStorage();
    const art = { kind: 'art', cardId: draft.content.aces[0]!.id } as const;
    await setDraftImage(storage, art, png);
    const first = (await saved()).aces[0]!.image!;
    expect(first).toMatch(/^art\/\w+\.png$/);
    await setDraftImage(storage, art, webp);
    const second = (await saved()).aces[0]!.image!;
    expect(files(storage)).toEqual([second]);

    await setDraftImage(storage, { kind: 'frame', suit: 'clubs' }, webp);
    expect((await saved()).frames.clubs).toMatch(/^frames\//);
    await setDraftImage(storage, { kind: 'frame', suit: 'clubs' }, null);
    expect((await saved()).frames).toEqual({});
    expect(files(storage)).toEqual([second]);

    await removeDraftCard(storage, art.cardId);
    expect((await saved()).aces).toHaveLength(3);
    expect(files(storage)).toEqual([]);
  });

  it('keeps a file that another card still uses', async () => {
    const storage = new MemorySetStorage();
    const [a, b] = draft.content.aces;
    await setDraftImage(storage, { kind: 'art', cardId: a!.id }, png);
    const image = store().draft!.content.aces[0]!.image;
    store().edit((c) => ({
      ...c,
      aces: c.aces.map((x) => (x.id === b!.id ? { ...x, image } : x)),
    }));
    await setDraftImage(storage, { kind: 'art', cardId: a!.id }, null);
    expect(files(storage)).toEqual([image]);
  });

  it('keeps the old image when the change cannot be saved', async () => {
    const storage = new MemorySetStorage();
    const art = { kind: 'art', cardId: draft.content.aces[0]!.id } as const;
    await setDraftImage(storage, art, png);
    const before = (await saved()).aces[0]!.image!;
    save.mockRejectedValueOnce(new Error('disk full'));
    await expect(setDraftImage(storage, art, webp)).rejects.toThrow("couldn't be saved");
    expect(store().draft!.content.aces[0]!.image).toBe(before);
    expect(files(storage)).toEqual([before]);
  });
});
