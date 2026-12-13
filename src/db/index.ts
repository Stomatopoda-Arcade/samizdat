import { openDatabaseAsync } from 'expo-sqlite';

import { migrate } from './migrate';
import { MIGRATIONS } from './migrations';
import type { Db } from './types';

export type { Db, Migration } from './types';

const DATABASE_NAME = 'samizdat.db';

let dbPromise: Promise<Db> | null = null;

async function open(): Promise<Db> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db, MIGRATIONS);
  return db;
}

/** Opens the app database once and brings its schema up to date. */
export function getDb(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = open().catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}
