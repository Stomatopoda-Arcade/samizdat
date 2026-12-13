import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import { publicKeyFromSeed } from '@/crypto/sign';
import { fingerprint } from '@/crypto/fingerprint';
import * as memory from '@/test/memorySecureStore';
import { openTestDb, type TestDb } from '@/test/nodeSqlite';

import { DISPLAY_NAME_MESSAGES, DisplayNameError } from '../displayName';
import { readSeed, saveSeed } from '../seedStore';
import {
  createIdentity,
  IdentityExistsError,
  IdentityMissingError,
  loadIdentity,
  loadSigningSeed,
  markBackupExported,
  renameIdentity,
} from '../service';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

describe('identity service', () => {
  let db: TestDb;

  beforeEach(async () => {
    memory.reset();
    db = openTestDb();
    await migrate(db, MIGRATIONS);
  });

  afterEach(() => db.close());

  describe('create', () => {
    it('stores the seed and a profile row whose key matches it', async () => {
      const identity = await createIdentity(db, '  Ada  ', () => 1234);

      expect(identity.displayName).toBe('Ada');
      expect(identity.createdAt).toBe(1234);
      expect(identity.backupExportedAt).toBeNull();
      const seed = await readSeed();
      expect(seed).not.toBeNull();
      expect(publicKeyFromSeed(seed!)).toEqual(identity.publicKey);
      expect(identity.fingerprint).toBe(fingerprint(identity.publicKey));
      expect(await loadIdentity(db)).toEqual(identity);
    });

    it('rejects an empty name without storing anything', async () => {
      await expect(createIdentity(db, '   ')).rejects.toThrow(
        new DisplayNameError(DISPLAY_NAME_MESSAGES.required),
      );
      expect(memory.store.size).toBe(0);
      expect(await loadIdentity(db)).toBeNull();
    });

    it('rejects a name over 32 characters without storing anything', async () => {
      await expect(createIdentity(db, 'x'.repeat(33))).rejects.toThrow(
        new DisplayNameError(DISPLAY_NAME_MESSAGES.tooLong),
      );
      expect(memory.store.size).toBe(0);
    });

    it('generates different keys for the same name on separate installs', async () => {
      const a = await createIdentity(db, 'Same');
      const other = openTestDb();
      await migrate(other, MIGRATIONS);
      memory.reset();
      const b = await createIdentity(other, 'Same');
      other.close();

      expect(a.publicKey).not.toEqual(b.publicKey);
      expect(a.fingerprint).not.toBe(b.fingerprint);
    });

    it('refuses to create a second ID', async () => {
      const first = await createIdentity(db, 'First');
      await expect(createIdentity(db, 'Second')).rejects.toThrow(IdentityExistsError);
      expect(await loadIdentity(db)).toEqual(first);
    });

    it('removes the seed if the profile row cannot be written', async () => {
      await db.execAsync('DROP TABLE profile; CREATE TABLE profile (id INTEGER);');
      await expect(createIdentity(db, 'Ada')).rejects.toThrow();
      expect(await readSeed()).toBeNull();
    });
  });

  describe('rename', () => {
    it('changes the name and keeps the key and fingerprint', async () => {
      const before = await createIdentity(db, 'Old');
      const after = await renameIdentity(db, ' New name ');

      expect(after.displayName).toBe('New name');
      expect(after.publicKey).toEqual(before.publicKey);
      expect(after.fingerprint).toBe(before.fingerprint);
      expect((await loadIdentity(db))?.displayName).toBe('New name');
    });

    it.each([
      ['', DISPLAY_NAME_MESSAGES.required],
      ['y'.repeat(33), DISPLAY_NAME_MESSAGES.tooLong],
    ])('rejects invalid name %j and keeps the old one', async (input, message) => {
      await createIdentity(db, 'Old');
      await expect(renameIdentity(db, input)).rejects.toThrow(message);
      expect((await loadIdentity(db))?.displayName).toBe('Old');
    });

    it('fails when there is no ID', async () => {
      await expect(renameIdentity(db, 'Name')).rejects.toThrow(IdentityMissingError);
    });
  });

  describe('load', () => {
    it('returns null on a fresh install', async () => {
      expect(await loadIdentity(db)).toBeNull();
    });

    it('deletes an orphaned seed when no profile row exists', async () => {
      await saveSeed(new Uint8Array(32).fill(9));
      expect(await loadIdentity(db)).toBeNull();
      expect(await readSeed()).toBeNull();
    });

    it('keeps the seed when the profile exists', async () => {
      await createIdentity(db, 'Ada');
      await loadIdentity(db);
      expect(await readSeed()).not.toBeNull();
    });
  });

  it('records when a backup was exported', async () => {
    await createIdentity(db, 'Ada');
    await markBackupExported(db, 99);
    expect((await loadIdentity(db))?.backupExportedAt).toBe(99);
  });

  describe('loadSigningSeed', () => {
    it('returns the seed matching the stored key', async () => {
      const identity = await createIdentity(db, 'Ada');
      expect(publicKeyFromSeed(await loadSigningSeed(db))).toEqual(identity.publicKey);
    });

    it('refuses a seed that does not match the stored key', async () => {
      await createIdentity(db, 'Ada');
      await saveSeed(new Uint8Array(32).fill(1));
      await expect(loadSigningSeed(db)).rejects.toThrow('does not match');
    });
  });
});
