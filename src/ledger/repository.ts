import { sign } from '@/crypto/sign';
import type { Db } from '@/db/types';

import {
  buildEntryBody,
  decodeEntryBody,
  encodeEntryBody,
  GENESIS_HASH,
  hashEntryBody,
  LEDGER_SIGNING_DOMAIN,
  type EntryBody,
  type EntryStatus,
  type NewEntry,
  type Outcome,
} from './entry';

/** An entry for this duel id is already in the ledger. */
export class DuplicateDuelError extends Error {
  override name = 'DuplicateDuelError';
  constructor() {
    super('This duel is already in your ledger.');
  }
}

export interface LedgerRow {
  seq: number;
  duel_id: Uint8Array;
  body: Uint8Array;
  hash: Uint8Array;
  prev_hash: Uint8Array;
  owner_sig: Uint8Array;
  outcome: string;
  status: string;
  opponent_pk: Uint8Array;
  opponent_name: string;
  recorded_at: number;
}

/** What the history list shows, from the denormalized columns. */
export interface EntrySummary {
  seq: number;
  duelId: Uint8Array;
  outcome: Outcome;
  status: EntryStatus;
  opponentPublicKey: Uint8Array;
  opponentName: string;
  recordedAt: number;
}

export interface StoredEntry {
  seq: number;
  body: EntryBody;
  hash: Uint8Array;
  ownerSig: Uint8Array;
}

// Appends are serialized in-process: each reads the current head, so two at once must not
// interleave between that read and their insert.
let queue: Promise<unknown> = Promise.resolve();

function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

/** The denormalized column values for a body. */
export function entryColumns(body: EntryBody) {
  return {
    duel_id: body.duelId,
    outcome: body.outcome,
    status: body.status,
    opponent_pk: body.opponent.pk,
    opponent_name: body.opponent.name,
    recorded_at: body.recordedAt,
  };
}

/** Inserts a fully formed entry row. Used by append and by backup restore. */
export async function insertEntryRow(
  db: Db,
  row: { body: Uint8Array; hash: Uint8Array; ownerSig: Uint8Array },
  body: EntryBody,
): Promise<void> {
  const c = entryColumns(body);
  await db.runAsync(
    `INSERT INTO ledger_entries (seq, duel_id, body, hash, prev_hash, owner_sig, outcome, status,
       opponent_pk, opponent_name, recorded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    body.seq,
    c.duel_id,
    row.body,
    row.hash,
    body.prev,
    row.ownerSig,
    c.outcome,
    c.status,
    c.opponent_pk,
    c.opponent_name,
    c.recorded_at,
  );
}

/**
 * Appends one entry, signed by the device owner, in a transaction that reads the chain head.
 * `alongside` runs in the same transaction, so a settlement can end the duel atomically with
 * recording it. Throws `DuplicateDuelError` if the duel is already recorded.
 */
export function appendEntry(
  db: Db,
  seed: Uint8Array,
  entry: NewEntry,
  alongside?: (db: Db) => Promise<void>,
): Promise<StoredEntry> {
  return serialized(async () => {
    let stored: StoredEntry | null = null;
    await db.withTransactionAsync(async () => {
      const existing = await db.getFirstAsync(
        'SELECT seq FROM ledger_entries WHERE duel_id = ?',
        entry.duelId,
      );
      if (existing) throw new DuplicateDuelError();
      const head = await db.getFirstAsync<{ seq: number; hash: Uint8Array }>(
        'SELECT seq, hash FROM ledger_entries ORDER BY seq DESC LIMIT 1',
      );
      const seq = (head?.seq ?? 0) + 1;
      const prev = head ? new Uint8Array(head.hash) : GENESIS_HASH;
      const body = buildEntryBody(entry, seq, prev);
      const bytes = encodeEntryBody(body);
      const hash = hashEntryBody(bytes);
      const ownerSig = sign(seed, LEDGER_SIGNING_DOMAIN, hash);
      await insertEntryRow(db, { body: bytes, hash, ownerSig }, body);
      await alongside?.(db);
      stored = { seq, body, hash, ownerSig };
    });
    return stored!;
  });
}

function toSummary(
  row: Omit<LedgerRow, 'body' | 'hash' | 'prev_hash' | 'owner_sig'>,
): EntrySummary {
  return {
    seq: row.seq,
    duelId: new Uint8Array(row.duel_id),
    outcome: row.outcome as Outcome,
    status: row.status as EntryStatus,
    opponentPublicKey: new Uint8Array(row.opponent_pk),
    opponentName: row.opponent_name,
    recordedAt: row.recorded_at,
  };
}

/** Every entry, newest first. */
export async function listEntries(db: Db): Promise<EntrySummary[]> {
  const rows = await db.getAllAsync<LedgerRow>(
    `SELECT seq, duel_id, outcome, status, opponent_pk, opponent_name, recorded_at
       FROM ledger_entries ORDER BY seq DESC`,
  );
  return rows.map(toSummary);
}

/** All rows in chain order, as stored. */
export async function listRows(db: Db): Promise<LedgerRow[]> {
  return db.getAllAsync<LedgerRow>('SELECT * FROM ledger_entries ORDER BY seq');
}

/** One entry with its decoded body, or null if missing or undecodable. */
export async function getEntry(db: Db, seq: number): Promise<StoredEntry | null> {
  const row = await db.getFirstAsync<LedgerRow>('SELECT * FROM ledger_entries WHERE seq = ?', seq);
  if (!row) return null;
  const body = decodeEntryBody(new Uint8Array(row.body));
  if (!body) return null;
  return {
    seq: row.seq,
    body,
    hash: new Uint8Array(row.hash),
    ownerSig: new Uint8Array(row.owner_sig),
  };
}

export async function getEntryByDuelId(db: Db, duelId: Uint8Array): Promise<StoredEntry | null> {
  const row = await db.getFirstAsync<{ seq: number }>(
    'SELECT seq FROM ledger_entries WHERE duel_id = ?',
    duelId,
  );
  return row ? getEntry(db, row.seq) : null;
}

export interface Totals {
  /** Confirmed wins. */
  wins: number;
  /** Confirmed losses. */
  losses: number;
  /** Unconfirmed duels, won or lost. */
  unconfirmed: number;
}

/** Free-play totals, counted over the denormalized columns. */
export async function getTotals(db: Db): Promise<Totals> {
  const row = await db.getFirstAsync<Totals>(
    `SELECT
       COALESCE(SUM(status = 'confirmed' AND outcome = 'win'), 0) AS wins,
       COALESCE(SUM(status = 'confirmed' AND outcome = 'loss'), 0) AS losses,
       COALESCE(SUM(status = 'unconfirmed'), 0) AS unconfirmed
     FROM ledger_entries`,
  );
  return {
    wins: Number(row?.wins ?? 0),
    losses: Number(row?.losses ?? 0),
    unconfirmed: Number(row?.unconfirmed ?? 0),
  };
}
