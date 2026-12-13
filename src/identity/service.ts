import { getRandomBytes } from 'expo-crypto';

import { fingerprint } from '@/crypto/fingerprint';
import { publicKeyFromSeed, SEED_LENGTH } from '@/crypto/sign';
import type { Db } from '@/db';

import { parseDisplayName } from './displayName';
import { deleteSeed, readSeed, saveSeed } from './seedStore';

export interface Identity {
  displayName: string;
  publicKey: Uint8Array;
  fingerprint: string;
  createdAt: number;
  /** When a backup was last exported (or restored from), or null if never. */
  backupExportedAt: number | null;
}

interface ProfileRow {
  display_name: string;
  public_key: Uint8Array;
  created_at: number;
  backup_exported_at: number | null;
}

export class IdentityExistsError extends Error {
  override name = 'IdentityExistsError';
  constructor() {
    super('A Samizdat ID already exists on this device.');
  }
}

export class IdentityMissingError extends Error {
  override name = 'IdentityMissingError';
  constructor() {
    super('No Samizdat ID exists on this device.');
  }
}

function toIdentity(row: ProfileRow): Identity {
  const publicKey = new Uint8Array(row.public_key);
  return {
    displayName: row.display_name,
    publicKey,
    fingerprint: fingerprint(publicKey),
    createdAt: row.created_at,
    backupExportedAt: row.backup_exported_at,
  };
}

async function readProfile(db: Db): Promise<ProfileRow | null> {
  return db.getFirstAsync<ProfileRow>(
    'SELECT display_name, public_key, created_at, backup_exported_at FROM profile WHERE id = 1',
  );
}

/**
 * Loads the device's Samizdat ID. With no profile row there is no ID: any seed left behind
 * (iOS Keychain items survive an uninstall) is deleted, so "no profile" always means "no ID".
 */
export async function loadIdentity(db: Db): Promise<Identity | null> {
  const row = await readProfile(db);
  if (!row) {
    await deleteSeed();
    return null;
  }
  return toIdentity(row);
}

/** Creates the device's Samizdat ID: a fresh Ed25519 seed from the platform CSPRNG. */
export async function createIdentity(
  db: Db,
  displayNameInput: string,
  now: () => number = Date.now,
): Promise<Identity> {
  const displayName = parseDisplayName(displayNameInput);
  if (await readProfile(db)) throw new IdentityExistsError();

  const seed = getRandomBytes(SEED_LENGTH);
  const publicKey = publicKeyFromSeed(seed);
  const createdAt = now();

  // Seed first, then the profile row: a crash in between leaves an orphaned seed that
  // loadIdentity cleans up, never a profile without its key.
  await saveSeed(seed);
  try {
    await db.runAsync(
      'INSERT INTO profile (id, display_name, public_key, created_at) VALUES (1, ?, ?, ?)',
      displayName,
      publicKey,
      createdAt,
    );
  } catch (error) {
    await deleteSeed();
    throw error;
  }
  return {
    displayName,
    publicKey,
    fingerprint: fingerprint(publicKey),
    createdAt,
    backupExportedAt: null,
  };
}

/** Changes the display name. The keypair and fingerprint stay the same. */
export async function renameIdentity(db: Db, displayNameInput: string): Promise<Identity> {
  const displayName = parseDisplayName(displayNameInput);
  const result = await db.runAsync('UPDATE profile SET display_name = ? WHERE id = 1', displayName);
  if (result.changes === 0) throw new IdentityMissingError();
  const row = await readProfile(db);
  if (!row) throw new IdentityMissingError();
  return toIdentity(row);
}

export async function markBackupExported(db: Db, at: number = Date.now()): Promise<void> {
  await db.runAsync('UPDATE profile SET backup_exported_at = ? WHERE id = 1', at);
}

/**
 * Reads the signing seed and checks it belongs to the stored public key. Callers must not
 * keep it longer than they need it.
 */
export async function loadSigningSeed(db: Db): Promise<Uint8Array> {
  const row = await readProfile(db);
  const seed = await readSeed();
  if (!row || !seed) throw new IdentityMissingError();
  const expected = new Uint8Array(row.public_key);
  const actual = publicKeyFromSeed(seed);
  if (expected.length !== actual.length || expected.some((b, i) => b !== actual[i])) {
    throw new Error('Stored key does not match the Samizdat ID');
  }
  return seed;
}
