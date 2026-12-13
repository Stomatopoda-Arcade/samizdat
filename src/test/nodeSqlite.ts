/// <reference types="node" />
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { Db } from '@/db/types';

type Params = unknown[];

function toParams(params: Params): SQLInputValue[] {
  const flat = params.length === 1 && Array.isArray(params[0]) ? (params[0] as unknown[]) : params;
  return flat as SQLInputValue[];
}

function normalizeRow<T>(row: unknown): T {
  if (row === undefined || row === null) return row as T;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row as Record<string, unknown>)) {
    // Return plain Uint8Array for BLOBs, as expo-sqlite does.
    out[key] = value instanceof Uint8Array ? new Uint8Array(value) : value;
  }
  return out as T;
}

export interface TestDb extends Db {
  close(): void;
}

/** A test-only Db backed by Node's built-in SQLite, with the same semantics the app relies on. */
export function openTestDb(path = ':memory:'): TestDb {
  const db = new DatabaseSync(path);
  let inTransaction = false;
  const adapter = {
    async execAsync(source: string) {
      db.exec(source);
    },
    async runAsync(source: string, ...params: Params) {
      const result = db.prepare(source).run(...toParams(params));
      return {
        lastInsertRowId: Number(result.lastInsertRowid),
        changes: Number(result.changes),
      };
    },
    async getFirstAsync(source: string, ...params: Params) {
      const row = db.prepare(source).get(...toParams(params));
      return row === undefined ? null : normalizeRow(row);
    },
    async getAllAsync(source: string, ...params: Params) {
      return db
        .prepare(source)
        .all(...toParams(params))
        .map((row: unknown) => normalizeRow(row));
    },
    async withTransactionAsync(task: () => Promise<void>) {
      if (inTransaction) throw new Error('Nested transactions are not supported');
      inTransaction = true;
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      } finally {
        inTransaction = false;
      }
    },
    close() {
      db.close();
    },
  };
  return adapter as unknown as TestDb;
}
