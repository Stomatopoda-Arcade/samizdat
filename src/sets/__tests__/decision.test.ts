import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';
import { manifest, zipSet } from '@/test/setFixtures';

import { decideInstall, needsReplaceConfirmation } from '../decision';
import { commitSetImport, countsBySuit, prepareSetImport } from '../importer';
import { removeSet } from '../installer';
import { getInstalledSet, listUniverses } from '../repository';
import { compareVersions } from '../semver';

describe('compareVersions', () => {
  it.each([
    ['1.0.0', '1.0.0', 0],
    ['1.1.0', '1.0.0', 1],
    ['1.0.0', '1.0.10', -1],
    ['2.0.0', '10.0.0', -1],
    ['1.0.0-alpha', '1.0.0', -1],
    ['1.0.0-alpha', '1.0.0-alpha.1', -1],
    ['1.0.0-alpha.1', '1.0.0-alpha.beta', -1],
    ['1.0.0-beta.2', '1.0.0-beta.11', -1],
    ['1.0.0-rc.1', '1.0.0-beta.11', 1],
    ['1.0.0+build.1', '1.0.0+build.2', 0],
  ])('%s vs %s → %d', (a, b, expected) => {
    expect(compareVersions(a, b)).toBe(expected);
    expect(compareVersions(b, a)).toBe(-expected || 0);
  });
});

describe('decideInstall', () => {
  const installed = { version: '1.0.0', contentHash: 'aaa' };

  it.each([
    [null, { version: '1.0.0', contentHash: 'aaa' }, 'new', false],
    [installed, { version: '1.0.0', contentHash: 'aaa' }, 'identical', false],
    [installed, { version: '9.9.9', contentHash: 'aaa' }, 'identical', false],
    [installed, { version: '1.1.0', contentHash: 'bbb' }, 'upgrade', false],
    [installed, { version: '0.9.0', contentHash: 'bbb' }, 'downgrade', true],
    [installed, { version: '1.0.0', contentHash: 'bbb' }, 'different-content', true],
  ] as const)('%j + %j → %s', (current, incoming, decision, confirm) => {
    expect(decideInstall(current, incoming)).toBe(decision);
    expect(needsReplaceConfirmation(decideInstall(current, incoming))).toBe(confirm);
  });
});

describe('import decisions end to end', () => {
  let db: TestDb;
  let storage: MemorySetStorage;

  beforeEach(async () => {
    db = await openMigratedDb();
    storage = new MemorySetStorage();
  });
  afterEach(() => db.close());

  const zip = (version: string, name = 'Test Set') => zipSet(manifest({ version, name }));

  it('new, identical, upgrade, downgrade and same-version-different-content', async () => {
    const first = await prepareSetImport(db, zip('1.0.0'));
    expect(first.decision).toBe('new');
    await commitSetImport(db, storage, first);

    const again = await prepareSetImport(db, zip('1.0.0'));
    expect(again.decision).toBe('identical');
    await commitSetImport(db, storage, again);
    expect(storage.dirs.size).toBe(1);

    const changed = await prepareSetImport(db, zip('1.0.0', 'Changed'));
    expect(changed.decision).toBe('different-content');

    const upgrade = await prepareSetImport(db, zip('1.1.0'));
    expect(upgrade.decision).toBe('upgrade');
    await commitSetImport(db, storage, upgrade);
    expect((await getInstalledSet(db, 'test.set'))?.version).toBe('1.1.0');

    const downgrade = await prepareSetImport(db, zip('1.0.0'));
    expect(downgrade.decision).toBe('downgrade');
    await commitSetImport(db, storage, downgrade);
    expect((await getInstalledSet(db, 'test.set'))?.version).toBe('1.0.0');
    expect(storage.dirs.size).toBe(1); // Only one version of a set id is installed.
  });

  it('counts cards by suit for the summary', async () => {
    const prepared = await prepareSetImport(db, zip('1.0.0'));
    expect(countsBySuit(prepared.set).hearts).toEqual({ characters: 1, aces: 1 });
  });

  it('drops the universe when its last set is removed, but not before', async () => {
    await commitSetImport(db, storage, await prepareSetImport(db, zip('1.0.0')));
    await commitSetImport(
      db,
      storage,
      await prepareSetImport(db, zipSet(manifest({ id: 'test.two' }))),
    );
    await removeSet(db, storage, 'test.set');
    expect((await listUniverses(db)).map((u) => u.setCount)).toEqual([1]);
    await removeSet(db, storage, 'test.two');
    expect(await listUniverses(db)).toEqual([]);
  });
});
