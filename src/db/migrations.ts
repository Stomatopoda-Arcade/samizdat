import type { Migration } from './types';

/**
 * Ordered schema migrations. Append new migrations to the end; never edit or reorder
 * ones that have shipped.
 */
export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    async up(db) {
      // Single-row table: the device holds at most one Samizdat ID.
      await db.execAsync(`
        CREATE TABLE profile (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          display_name TEXT NOT NULL,
          public_key BLOB NOT NULL,
          created_at INTEGER NOT NULL,
          backup_exported_at INTEGER
        );
      `);
    },
  },
];
