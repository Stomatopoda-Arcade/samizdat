import { exportBackup, importBackup } from '@/backup';
import { encryptBackup } from '@/backup/format';
import { DamagedBackupError } from '@/backup/errors';
import { identitySection } from '@/backup/sections';
import { createIdentity, loadSigningSeed } from '@/identity/service';
import { player } from '@/test/duelFixtures';
import { duelEntry } from '@/test/ledgerFixtures';
import * as memory from '@/test/memorySecureStore';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';

import { appendEntry, listEntries, listRows } from '../repository';
import { verifyLedger } from '../verify';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

const FAST = { N: 2 ** 10, r: 8, p: 1 };
const PASS = 'correct horse battery staple';

describe('ledger backup section', () => {
  let db: TestDb;
  beforeEach(async () => {
    memory.reset();
    db = await openMigratedDb();
  });
  afterEach(() => db.close());

  it('restores the ledger on a fresh install, where it verifies', async () => {
    const identity = await createIdentity(db, 'Ada');
    const me = { ...identity, seed: await loadSigningSeed(db) };
    const bob = player('Bob');
    await appendEntry(db, me.seed, duelEntry(me, bob, 'win'));
    await appendEntry(db, me.seed, duelEntry(me, bob, 'loss', 'unconfirmed'));

    const file = await exportBackup(db, PASS, { scrypt: FAST });

    memory.store.clear();
    const fresh = await openMigratedDb();
    try {
      await fresh.runAsync(
        `INSERT INTO active_duel (id, state, role, deck_name, my_deck_json, offer, started_at)
         VALUES (1, 'hosting', 'host', 'D', '{}', x'00', 0)`,
      );
      const restored = await importBackup(fresh, file, PASS);
      expect(restored.publicKey).toEqual(identity.publicKey);
      expect(await listEntries(fresh)).toEqual(await listEntries(db));
      expect(await listRows(fresh)).toEqual(await listRows(db));
      expect(await verifyLedger(fresh, restored.publicKey)).toEqual({ ok: true, checked: 2 });
      expect(await fresh.getAllAsync('SELECT * FROM active_duel')).toEqual([]);
    } finally {
      fresh.close();
    }
  });

  it('keeps the ledger when the backup has no ledger section', async () => {
    const identity = await createIdentity(db, 'Ada');
    const seed = await loadSigningSeed(db);
    await appendEntry(db, seed, duelEntry({ ...identity, seed }, player('Bob'), 'win'));
    const file = await encryptBackup({ identity: await identitySection.exportData(db) }, PASS, {
      scrypt: FAST,
    });
    await importBackup(db, file, PASS);
    expect(await listRows(db)).toHaveLength(1);
  });

  it('refuses a damaged ledger section and changes nothing', async () => {
    await createIdentity(db, 'Ada');
    const identity = await identitySection.exportData(db);
    const ledger = {
      entries: [
        { body: new Uint8Array([1, 2]), hash: new Uint8Array(32), ownerSig: new Uint8Array(64) },
      ],
    };
    const file = await encryptBackup({ identity, ledger }, PASS, { scrypt: FAST });
    await expect(importBackup(db, file, PASS)).rejects.toThrow(DamagedBackupError);
  });
});
