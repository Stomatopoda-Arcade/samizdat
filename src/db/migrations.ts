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
  {
    version: 2,
    async up(db) {
      // Installed sets. Directory names are relative to the sets folder, because the app's
      // absolute document path can change between launches on iOS.
      await db.execAsync(`
        CREATE TABLE universes (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT
        );
        CREATE TABLE sets (
          id TEXT PRIMARY KEY,
          version TEXT NOT NULL,
          name TEXT NOT NULL,
          universe_id TEXT NOT NULL REFERENCES universes(id),
          content_hash TEXT NOT NULL,
          manifest_json TEXT NOT NULL,
          dir TEXT NOT NULL UNIQUE,
          installed_at INTEGER NOT NULL
        );
        CREATE INDEX sets_by_universe ON sets(universe_id);
        CREATE TABLE cards (
          set_id TEXT NOT NULL REFERENCES sets(id) ON DELETE CASCADE,
          card_id TEXT NOT NULL,
          kind TEXT NOT NULL CHECK (kind IN ('character', 'ace')),
          suit TEXT NOT NULL CHECK (suit IN ('spades', 'hearts', 'diamonds', 'clubs')),
          name TEXT NOT NULL,
          -- Case-folded name and newline-separated case-folded tags, for search.
          name_folded TEXT NOT NULL,
          tags_text TEXT NOT NULL,
          position INTEGER NOT NULL,
          json TEXT NOT NULL,
          PRIMARY KEY (set_id, card_id)
        );
        -- Small key-value flags, such as whether the demo set was offered on first run.
        CREATE TABLE app_state (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `);
    },
  },
  {
    version: 3,
    async up(db) {
      // Decks: nine fixed slots, each a `setId/cardId` card reference or null when empty.
      // References are deliberately not foreign keys to `cards`: removing or upgrading a set
      // leaves them in place, and they show as missing until the card is installed again.
      await db.execAsync(`
        CREATE TABLE decks (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          leader_ref TEXT,
          spades_ref TEXT,
          hearts_ref TEXT,
          diamonds_ref TEXT,
          clubs_ref TEXT,
          ace_spades_ref TEXT,
          ace_hearts_ref TEXT,
          ace_diamonds_ref TEXT,
          ace_clubs_ref TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );
      `);
    },
  },
];
