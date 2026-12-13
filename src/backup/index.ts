import { fingerprint } from '@/crypto/fingerprint';
import { publicKeyFromSeed } from '@/crypto/sign';
import type { Db } from '@/db';
import { loadIdentity, type Identity } from '@/identity/service';
import { deleteSeed, readSeed, saveSeed } from '@/identity/seedStore';

import { DamagedBackupError } from './errors';
import {
  decryptBackup,
  encryptBackup,
  type BackupSections,
  type EncryptOptions,
  type KdfProgress,
} from './format';
import { IDENTITY_SECTION, identitySectionSchema, SECTIONS, type BackupSection } from './sections';

export * from './errors';
export {
  BACKUP_FILE_EXTENSION,
  checkPassphrase,
  MIN_PASSPHRASE_LENGTH,
  parseEnvelope,
} from './format';

/** Builds the encrypted backup file text from every registered section. */
export async function exportBackup(
  db: Db,
  passphrase: string,
  options: EncryptOptions & { sections?: readonly BackupSection<unknown>[] } = {},
): Promise<string> {
  const sections: BackupSections = {};
  for (const section of options.sections ?? SECTIONS) {
    sections[section.name] = await section.exportData(db);
  }
  return encryptBackup(sections, passphrase, options);
}

export interface ImportOptions extends KdfProgress {
  sections?: readonly BackupSection<unknown>[];
  now?: () => number;
}

/** A decrypted, fully validated backup, ready to apply. Nothing has been written yet. */
export interface PreparedImport {
  /** What will be restored, for the replace-ID confirmation. */
  identity: { displayName: string; fingerprint: string };
  readonly seed: Uint8Array;
  readonly sections: readonly { section: BackupSection<unknown>; data: unknown }[];
}

/** Step 1 of import: decrypt and validate every known section in memory. */
export async function prepareImport(
  fileText: string,
  passphrase: string,
  options: Pick<ImportOptions, 'sections' | 'onProgress'> = {},
): Promise<PreparedImport> {
  const decrypted = await decryptBackup(fileText, passphrase, options);

  const identity = identitySectionSchema.safeParse(decrypted[IDENTITY_SECTION]);
  if (!identity.success) throw new DamagedBackupError();

  // Sections this app version does not know are ignored.
  const sections: { section: BackupSection<unknown>; data: unknown }[] = [];
  for (const section of options.sections ?? SECTIONS) {
    if (!(section.name in decrypted)) continue;
    const parsed = section.schema.safeParse(decrypted[section.name]);
    if (!parsed.success) throw new DamagedBackupError();
    sections.push({ section, data: parsed.data });
  }

  return {
    identity: {
      displayName: identity.data.displayName,
      fingerprint: fingerprint(publicKeyFromSeed(identity.data.seed)),
    },
    seed: identity.data.seed,
    sections,
  };
}

/**
 * Step 2 of import, all or nothing: write all SQLite changes in one transaction, with the seed
 * written to secure storage as its last step, so a failure rolls the database back. If the
 * commit itself fails after the seed was written, the previous seed is put back.
 */
export async function applyImport(
  db: Db,
  prepared: PreparedImport,
  options: Pick<ImportOptions, 'now'> = {},
): Promise<Identity> {
  const previousSeed = await readSeed();
  const context = { now: (options.now ?? Date.now)() };
  let seedReplaced = false;
  try {
    await db.withTransactionAsync(async () => {
      for (const { section, data } of prepared.sections) {
        await section.importDb(db, data, context);
      }
      await saveSeed(prepared.seed);
      seedReplaced = true;
    });
  } catch (error) {
    if (seedReplaced) {
      if (previousSeed) await saveSeed(previousSeed);
      else await deleteSeed();
    }
    throw error;
  }

  const restored = await loadIdentity(db);
  if (!restored) throw new Error('Import finished without a Samizdat ID');
  return restored;
}

/** Decrypts, validates and applies a backup in one step. */
export async function importBackup(
  db: Db,
  fileText: string,
  passphrase: string,
  options: ImportOptions = {},
): Promise<Identity> {
  return applyImport(db, await prepareImport(fileText, passphrase, options), options);
}
