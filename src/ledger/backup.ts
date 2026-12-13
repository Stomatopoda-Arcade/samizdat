import { z } from 'zod';

import type { BackupSection } from '@/backup/sections';
import { SIGNATURE_LENGTH } from '@/crypto/sign';
import { bytesSchema } from '@/duel/deck';

import { decodeEntryBody, HASH_LENGTH } from './entry';
import { insertEntryRow, listRows } from './repository';

export const LEDGER_SECTION = 'ledger';

const entrySchema = z.object({
  body: z
    .custom<Uint8Array>((value) => value instanceof Uint8Array)
    .refine((body) => decodeEntryBody(body) !== null, 'not a ledger entry'),
  hash: bytesSchema(HASH_LENGTH),
  ownerSig: bytesSchema(SIGNATURE_LENGTH),
});

export const ledgerSectionSchema = z.object({
  entries: z
    .array(entrySchema)
    .refine(
      (entries) => entries.every((e, i) => decodeEntryBody(e.body)?.seq === i + 1),
      'entries out of order',
    ),
});

export type LedgerSection = z.infer<typeof ledgerSectionSchema>;

/**
 * The ledger, exactly as stored: each entry's body, hash and owner signature. Restoring replaces
 * the ledger, and it verifies again because the identity is restored alongside it. Any duel in
 * progress is dropped, since it belongs to the identity being replaced.
 */
export const ledgerSection: BackupSection<LedgerSection> = {
  name: LEDGER_SECTION,
  schema: ledgerSectionSchema,
  async exportData(db) {
    const rows = await listRows(db);
    return {
      entries: rows.map((row) => ({
        body: new Uint8Array(row.body),
        hash: new Uint8Array(row.hash),
        ownerSig: new Uint8Array(row.owner_sig),
      })),
    };
  },
  async importDb(db, data) {
    await db.runAsync('DELETE FROM ledger_entries');
    await db.runAsync('DELETE FROM active_duel');
    for (const entry of data.entries) {
      await insertEntryRow(db, entry, decodeEntryBody(entry.body)!);
    }
  },
};
