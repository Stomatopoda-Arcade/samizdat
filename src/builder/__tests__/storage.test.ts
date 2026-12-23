import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import { cleanUpSetStorage, installSet } from '@/sets/installer';
import { DEMO_SET_ID } from '@/sets/demo';
import { getInstalledSet } from '@/sets/repository';
import { SUITS } from '@/sets/schema';
import { readyContent } from '@/test/draftFixtures';
import { MemorySetStorage } from '@/test/memorySetStorage';
import { openTestDb, type TestDb } from '@/test/nodeSqlite';
import { loadedSet, openMigratedDb } from '@/test/setDb';
import { character, PNG_BYTES } from '@/test/setFixtures';

import { startNewRelease, startNewSet } from '../copy';
import {
  buildDraft,
  countDrafts,
  getDraft,
  insertDraft,
  listDrafts,
  recordRelease,
  saveContent,
} from '../repository';
import { cleanUpDraftStorage, deleteDraft, writeDraftFile } from '../storage';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

let db: TestDb;
let sets: MemorySetStorage;
let drafts: MemorySetStorage;

beforeEach(async () => {
  db = await openMigratedDb();
  sets = new MemorySetStorage();
  drafts = new MemorySetStorage();
});
afterEach(() => db.close());

describe('drafts table', () => {
  it('is added to a version 6 database without touching its data', async () => {
    const old = openTestDb();
    await migrate(old, MIGRATIONS.slice(0, 6));
    await old.runAsync("INSERT INTO app_state (key, value) VALUES ('a', 'b')");
    await migrate(old, MIGRATIONS);
    expect(await countDrafts(old)).toBe(0);
    expect(await old.getFirstAsync('SELECT value FROM app_state')).toEqual({ value: 'b' });
    old.close();
  });

  it('saves, lists by last edit, records releases and deletes', async () => {
    const a = await insertDraft(db, buildDraft(readyContent('A'), null, 1));
    const b = await insertDraft(db, buildDraft(readyContent('B'), null, 2));
    expect((await listDrafts(db)).map((d) => d.content.name)).toEqual(['B', 'A']);
    await saveContent(db, a.id, { ...a.content, name: 'A2' }, 3);
    await recordRelease(db, a.id, '1.0.0', 'hash');
    expect((await listDrafts(db)).map((d) => d.content.name)).toEqual(['A2', 'B']);
    expect(await getDraft(db, a.id)).toMatchObject({
      releasedVersion: '1.0.0',
      releasedHash: 'hash',
    });
    await writeDraftFile(drafts, b.id, 'art/x.png', PNG_BYTES);
    await deleteDraft(db, drafts, b.id);
    expect(await getDraft(db, b.id)).toBeNull();
    expect(drafts.dirs.size).toBe(0);
    await expect(saveContent(db, b.id, b.content)).rejects.toThrow('no longer exists');
  });

  it('refuses a second draft of one set', async () => {
    const content = readyContent();
    await insertDraft(db, buildDraft(content));
    await expect(insertDraft(db, buildDraft(content))).rejects.toThrow();
  });
});

describe('cleanup', () => {
  it('removes only draft folders without a draft, and never a draft for a set', async () => {
    const draft = await insertDraft(db, buildDraft(readyContent()));
    await writeDraftFile(drafts, draft.id, 'art/x.png', PNG_BYTES);
    await writeDraftFile(drafts, 'left-over', 'art/x.png', PNG_BYTES);
    await cleanUpSetStorage(db, sets);
    await cleanUpDraftStorage(db, drafts);
    expect([...drafts.dirs.keys()]).toEqual([draft.id]);
  });
});

describe('copying an installed set', () => {
  const withArt = (id = 'press.core') => {
    const set = loadedSet({
      id,
      version: '1.2.0',
      authors: ['Grace'],
      license: 'CC0-1.0',
      characters: SUITS.map((s) => ({ ...character(s), image: 'art/a.png' })),
    });
    return { ...set, files: new Map([...set.files, ['art/a.png', PNG_BYTES]]) };
  };

  it('continues a set with its id, version, cards and images', async () => {
    const installed = await installSet(db, sets, withArt());
    const draft = await startNewRelease(db, { sets, drafts }, 'press.core');
    expect(draft).toMatchObject({
      releasedVersion: '1.2.0',
      releasedHash: installed.contentHash,
      content: { setId: 'press.core', authors: ['Grace'], universe: { id: 'test' } },
    });
    expect(draft.content.characters[0]!.id).toBe('spades-character-1');
    expect(drafts.dirs.get(draft.id)?.get('art/a.png')).toEqual(PNG_BYTES);
    expect(await getInstalledSet(db, 'press.core')).toEqual(installed);
  });

  it('opens the existing draft unchanged instead of making a second one', async () => {
    await installSet(db, sets, withArt());
    const first = await startNewRelease(db, { sets, drafts }, 'press.core');
    await saveContent(db, first.id, { ...first.content, name: 'Edited' });
    const again = await startNewRelease(db, { sets, drafts }, 'press.core');
    expect(again.id).toBe(first.id);
    expect(again.content.name).toBe('Edited');
    expect(await countDrafts(db)).toBe(1);
  });

  it('copies a set as a new one, crediting the original authors', async () => {
    await installSet(db, sets, withArt());
    const draft = await startNewSet(db, { sets, drafts }, 'press.core', 'My Press', 'Ada');
    expect(draft.releasedVersion).toBeNull();
    expect(draft.content).toMatchObject({
      name: 'My Press',
      authors: ['Grace', 'Ada'],
      license: 'CC0-1.0',
      universe: { id: 'test' },
    });
    expect(draft.content.setId).toMatch(/^my-press-/);
    expect(draft.content.characters[0]!.id).toBe('spades-character-1');
  });

  it('only copies the demo set as a new one', async () => {
    await installSet(db, sets, withArt(DEMO_SET_ID));
    await expect(startNewRelease(db, { sets, drafts }, DEMO_SET_ID)).rejects.toThrow('demo');
    await expect(
      startNewSet(db, { sets, drafts }, DEMO_SET_ID, 'Mine', 'Ada'),
    ).resolves.toBeTruthy();
  });

  it('leaves nothing behind when copying fails', async () => {
    await installSet(db, sets, withArt());
    drafts.failOn('writeFile');
    await expect(startNewRelease(db, { sets, drafts }, 'press.core')).rejects.toThrow('simulated');
    expect(await countDrafts(db)).toBe(0);
    expect(drafts.dirs.size).toBe(0);
  });
});
