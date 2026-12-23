import { buildDraft, insertDraft, listDrafts } from '@/builder/repository';
import { signingDomain } from '@/crypto/encoding';
import { sign, verify } from '@/crypto/sign';
import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import type { Db } from '@/db/types';
import { createIdentity, loadIdentity, loadSigningSeed } from '@/identity/service';
import { readSeed } from '@/identity/seedStore';
import { readyContent } from '@/test/draftFixtures';
import * as memory from '@/test/memorySecureStore';
import { openTestDb, type TestDb } from '@/test/nodeSqlite';

import { DamagedBackupError, exportBackup, importBackup, WrongPassphraseOrDamagedError } from '..';
import { encryptBackup } from '../format';
import { identitySection } from '../sections';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

const FAST = { N: 2 ** 10, r: 8, p: 1 };
const PASS = 'correct horse battery staple';

async function freshDb(): Promise<TestDb> {
  const db = openTestDb();
  await migrate(db, MIGRATIONS);
  return db;
}

/** Simulates a second device: a separate database and an empty secure store. */
async function onOtherDevice<T>(run: (db: TestDb) => Promise<T>): Promise<T> {
  const saved = new Map(memory.store);
  memory.store.clear();
  const db = await freshDb();
  try {
    return await run(db);
  } finally {
    db.close();
    memory.store.clear();
    saved.forEach((v, k) => memory.store.set(k, v));
  }
}

describe('backup export and import', () => {
  let db: TestDb;

  beforeEach(async () => {
    memory.reset();
    db = await freshDb();
  });

  afterEach(() => db.close());

  it('leaves set drafts out of the backup, and keeps those already on the device', async () => {
    await createIdentity(db, 'Ada', () => 111);
    await insertDraft(db, buildDraft(readyContent('Not backed up')));
    const file = await exportBackup(db, PASS, { scrypt: FAST });
    await onOtherDevice(async (other) => {
      await insertDraft(other, buildDraft(readyContent('Already here')));
      await importBackup(other, file, PASS);
      const names = (await listDrafts(other)).map((d) => d.content.name);
      expect(names).toEqual(['Already here']);
    });
  });

  it('restores the same name and fingerprint on a fresh install', async () => {
    const original = await createIdentity(db, 'Ada', () => 111);
    const file = await exportBackup(db, PASS, { scrypt: FAST });

    const restored = await onOtherDevice(async (other) => {
      const identity = await importBackup(other, file, PASS, { now: () => 222 });
      expect(await loadIdentity(other)).toEqual(identity);
      return identity;
    });

    expect(restored.displayName).toBe('Ada');
    expect(restored.fingerprint).toBe(original.fingerprint);
    expect(restored.publicKey).toEqual(original.publicKey);
    expect(restored.createdAt).toBe(111);
    expect(restored.backupExportedAt).toBe(222);
  });

  it('restores a key that still signs for the original public key', async () => {
    const original = await createIdentity(db, 'Ada');
    const file = await exportBackup(db, PASS, { scrypt: FAST });
    const domain = signingDomain('test');

    const signature = await onOtherDevice(async (other) => {
      await importBackup(other, file, PASS);
      return sign(await loadSigningSeed(other), domain, { hello: 'world' });
    });

    expect(verify(original.publicKey, domain, { hello: 'world' }, signature)).toBe(true);
  });

  it('ignores unknown sections', async () => {
    const original = await createIdentity(db, 'Ada');
    const identity = await identitySection.exportData(db);
    const file = await encryptBackup({ identity, ledger2099: { rows: [1, 2] } }, PASS, {
      scrypt: FAST,
    });

    const restored = await onOtherDevice((other) => importBackup(other, file, PASS));
    expect(restored.fingerprint).toBe(original.fingerprint);
  });

  it('refuses a backup without an identity section', async () => {
    const file = await encryptBackup({ other: 1 }, PASS, { scrypt: FAST });
    await expect(importBackup(db, file, PASS)).rejects.toThrow(DamagedBackupError);
  });

  it('refuses an identity section that fails validation', async () => {
    const file = await encryptBackup(
      { identity: { displayName: '', seed: new Uint8Array(32), createdAt: 0 } },
      PASS,
      { scrypt: FAST },
    );
    await expect(importBackup(db, file, PASS)).rejects.toThrow(DamagedBackupError);
  });

  describe('all or nothing', () => {
    async function setUpTwoIdentities() {
      const backedUp = await onOtherDevice(async (other) => {
        const identity = await createIdentity(other, 'Backed up');
        return { identity, file: await exportBackup(other, PASS, { scrypt: FAST }) };
      });
      const current = await createIdentity(db, 'Current');
      const currentSeed = await readSeed();
      return { backedUp, current, currentSeed };
    }

    it('replaces an existing ID on success', async () => {
      const { backedUp } = await setUpTwoIdentities();
      const restored = await importBackup(db, backedUp.file, PASS);
      expect(restored.fingerprint).toBe(backedUp.identity.fingerprint);
      expect((await loadIdentity(db))?.displayName).toBe('Backed up');
    });

    it('leaves the prior identity intact when the seed write fails', async () => {
      const { backedUp, current, currentSeed } = await setUpTwoIdentities();
      memory.failures.nextSet = new Error('keychain unavailable');

      await expect(importBackup(db, backedUp.file, PASS)).rejects.toThrow('keychain unavailable');

      expect(await loadIdentity(db)).toEqual(current);
      expect(await readSeed()).toEqual(currentSeed);
    });

    it('restores the previous seed when the commit fails after the seed write', async () => {
      const { backedUp, currentSeed } = await setUpTwoIdentities();
      const failingCommit: Db = {
        ...db,
        execAsync: db.execAsync,
        runAsync: db.runAsync,
        getFirstAsync: db.getFirstAsync,
        getAllAsync: db.getAllAsync,
        withTransactionAsync: async (task) => {
          await db.withTransactionAsync(async () => {
            await task();
            throw new Error('commit failed');
          });
        },
      };

      await expect(importBackup(failingCommit, backedUp.file, PASS)).rejects.toThrow(
        'commit failed',
      );
      expect(await readSeed()).toEqual(currentSeed);
      expect((await loadIdentity(db))?.displayName).toBe('Current');
    });

    it('changes nothing with the wrong passphrase', async () => {
      const { backedUp, current, currentSeed } = await setUpTwoIdentities();
      await expect(importBackup(db, backedUp.file, 'wrong passphrase!')).rejects.toThrow(
        WrongPassphraseOrDamagedError,
      );
      expect(await loadIdentity(db)).toEqual(current);
      expect(await readSeed()).toEqual(currentSeed);
    });
  });
});
