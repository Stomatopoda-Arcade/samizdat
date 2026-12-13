import { z } from 'zod';

import type { CborValue } from '@/crypto/encoding';
import { publicKeyFromSeed, SEED_LENGTH } from '@/crypto/sign';
import type { Db } from '@/db';
import { decksSection } from '@/decks/backup';
import { displayNameSchema } from '@/identity/displayName';
import { loadSigningSeed } from '@/identity/service';
import { ledgerSection } from '@/ledger/backup';

/**
 * A named part of the backup. Later changes (starting with the ledger) register more sections;
 * adding one needs no format version bump, because importers ignore sections they don't know.
 */
export interface BackupSection<T> {
  name: string;
  /** Validates the decrypted section. */
  schema: z.ZodType<T>;
  exportData(db: Db): Promise<T & CborValue>;
  /** Writes the section into SQLite. Runs inside the single import transaction. */
  importDb(db: Db, data: T, context: ImportContext): Promise<void>;
}

export interface ImportContext {
  now: number;
}

const seedSchema = z
  .custom<Uint8Array>((value) => value instanceof Uint8Array)
  .refine((value) => value.length === SEED_LENGTH, `seed must be ${SEED_LENGTH} bytes`);

export const identitySectionSchema = z.object({
  displayName: displayNameSchema,
  seed: seedSchema,
  createdAt: z.number().int().nonnegative(),
});

export type IdentitySection = z.infer<typeof identitySectionSchema>;

export const IDENTITY_SECTION = 'identity';

export const identitySection: BackupSection<IdentitySection> = {
  name: IDENTITY_SECTION,
  schema: identitySectionSchema,
  async exportData(db) {
    const row = await db.getFirstAsync<{ display_name: string; created_at: number }>(
      'SELECT display_name, created_at FROM profile WHERE id = 1',
    );
    if (!row) throw new Error('No Samizdat ID to back up.');
    const seed = await loadSigningSeed(db);
    return { displayName: row.display_name, seed, createdAt: row.created_at };
  },
  // The seed itself is written to secure storage by the import pipeline, after this step.
  async importDb(db, data, { now }) {
    await db.runAsync('DELETE FROM profile');
    await db.runAsync(
      `INSERT INTO profile (id, display_name, public_key, created_at, backup_exported_at)
       VALUES (1, ?, ?, ?, ?)`,
      data.displayName,
      publicKeyFromSeed(data.seed),
      data.createdAt,
      now,
    );
  },
};

/** Every section this app version knows, in import order. Identity is required. */
export const SECTIONS: readonly BackupSection<unknown>[] = [
  identitySection,
  decksSection,
  ledgerSection,
];
