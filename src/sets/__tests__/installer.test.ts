import type { Db } from '@/db/types';
import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { loadedSet, openMigratedDb } from '@/test/setDb';
import { PNG_BYTES } from '@/test/setFixtures';

import type { LoadedSet } from '../archive';
import { cleanUpSetStorage, installSet, removeSet, setDirName } from '../installer';
import { getInstalledSet, listCards, listUniverses } from '../repository';

let db: TestDb;
let storage: MemorySetStorage;

beforeEach(async () => {
  db = await openMigratedDb();
  storage = new MemorySetStorage();
});
afterEach(() => db.close());

function withImage(set: LoadedSet): LoadedSet {
  return { ...set, files: new Map([...set.files, ['frames/spades.png', PNG_BYTES]]) };
}

const v1 = withImage(loadedSet({ version: '1.0.0', frames: { spades: 'frames/spades.png' } }));
const v2 = withImage(
  loadedSet({ version: '1.1.0', name: 'Upgraded', frames: { spades: 'frames/spades.png' } }),
);

/** A Db whose transaction fails after writing some rows, as a crash mid-write would. */
function failingDb(base: Db): Db {
  return {
    ...base,
    runAsync: (async (source: string, ...params: unknown[]) => {
      if (source.includes('INSERT INTO cards')) throw new Error('simulated SQLite failure');
      return (base.runAsync as (...a: unknown[]) => unknown)(source, ...params);
    }) as Db['runAsync'],
    getFirstAsync: base.getFirstAsync.bind(base),
    getAllAsync: base.getAllAsync.bind(base),
    execAsync: base.execAsync.bind(base),
    withTransactionAsync: base.withTransactionAsync.bind(base),
  };
}

async function expectV1Intact() {
  const set = await getInstalledSet(db, 'test.set');
  expect(set).toMatchObject({ version: '1.0.0', dir: setDirName('test.set', v1.contentHash) });
  expect(await listCards(db, 'test.set')).toHaveLength(8);
  expect([...storage.dirs.keys()]).toEqual([set!.dir]);
  expect(storage.dirs.get(set!.dir)!.get('frames/spades.png')).toEqual(PNG_BYTES);
}

describe('installSet', () => {
  it('installs into <setId>@<hash12> with every file', async () => {
    const installed = await installSet(db, storage, v1, { now: 5 });
    expect(installed.dir).toBe(`test.set@${v1.contentHash.slice(0, 12)}`);
    expect(installed.installedAt).toBe(5);
    expect([...storage.dirs.get(installed.dir)!.keys()].sort()).toEqual([
      'frames/spades.png',
      'set.json',
    ]);
  });

  it('upgrades: replaces rows and deletes the old directory', async () => {
    await installSet(db, storage, v1);
    const installed = await installSet(db, storage, v2);
    expect(installed).toMatchObject({ version: '1.1.0', name: 'Upgraded' });
    expect([...storage.dirs.keys()]).toEqual([installed.dir]);
  });

  describe('a failed upgrade leaves the previous version intact', () => {
    beforeEach(async () => {
      await installSet(db, storage, v1);
    });

    it.each([
      ['creating the staging directory', 'createDir' as const, 1],
      ['writing set.json', 'writeFile' as const, 1],
      ['writing an image', 'writeFile' as const, 2],
      ['renaming into place', 'rename' as const, 1],
    ])('when %s fails', async (_, op, nth) => {
      storage.failOn(op, nth);
      await expect(installSet(db, storage, v2)).rejects.toThrow(/simulated/);
      await expectV1Intact();
    });

    it('when the database transaction fails', async () => {
      await expect(installSet(failingDb(db), storage, v2)).rejects.toThrow(/simulated SQLite/);
      await expectV1Intact();
    });

    it('when cleaning up after a failure also fails, launch cleanup finishes the job', async () => {
      storage.failOn('rename');
      storage.failOn('remove');
      await expect(installSet(db, storage, v2)).rejects.toThrow(/simulated/);
      expect(storage.dirs.size).toBe(2); // The staging directory was left behind.
      await cleanUpSetStorage(db, storage);
      await expectV1Intact();
    });
  });

  it('when deleting the old directory fails, the upgrade stands and cleanup removes it', async () => {
    const old = await installSet(db, storage, v1);
    storage.failOn('remove');
    const installed = await installSet(db, storage, v2);
    expect(installed.version).toBe('1.1.0');
    expect(storage.dirs.has(old.dir)).toBe(true);
    expect(await cleanUpSetStorage(db, storage)).toEqual([old.dir]);
    expect([...storage.dirs.keys()]).toEqual([installed.dir]);
  });

  it('replaces an unreferenced leftover with the same final name', async () => {
    await storage.createDir(setDirName('test.set', v1.contentHash));
    const installed = await installSet(db, storage, v1);
    expect(storage.dirs.get(installed.dir)!.size).toBe(2);
  });

  it('refuses to overwrite the directory of the installed version', async () => {
    await installSet(db, storage, v1);
    await expect(installSet(db, storage, v1)).rejects.toThrow(/already installed/);
    await expectV1Intact();
  });
});

describe('cleanUpSetStorage', () => {
  it('removes staging and orphan directories and keeps installed ones', async () => {
    const installed = await installSet(db, storage, v1);
    await storage.createDir('.staging-abc');
    await storage.createDir('other.set@123456789abc');
    expect((await cleanUpSetStorage(db, storage)).sort()).toEqual([
      '.staging-abc',
      'other.set@123456789abc',
    ]);
    expect([...storage.dirs.keys()]).toEqual([installed.dir]);
  });
});

describe('removeSet', () => {
  it('deletes rows, files and the now-empty universe', async () => {
    await installSet(db, storage, v1);
    await removeSet(db, storage, 'test.set');
    expect(await getInstalledSet(db, 'test.set')).toBeNull();
    expect(await listUniverses(db)).toEqual([]);
    expect(storage.dirs.size).toBe(0);
  });
});
