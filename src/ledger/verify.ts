import { verify } from '@/crypto/sign';
import type { Db } from '@/db/types';
import { DuelCodeError, equalBytes, parseEnvelopeBytes } from '@/duel/envelope';
import { checkCountersign, checkResult } from '@/duel/settlement';

import {
  decodeEntryBody,
  GENESIS_HASH,
  hashEntryBody,
  LEDGER_SIGNING_DOMAIN,
  type EntryBody,
} from './entry';
import { entryColumns, listRows, type LedgerRow } from './repository';

export type LedgerFailureReason =
  /** The entry's contents, or its stored details, don't match its hash. */
  | 'hash'
  /** The entry doesn't follow on from the one before it. */
  | 'link'
  /** The entry isn't signed by this device's Samizdat ID. */
  | 'owner-signature'
  /** The winner's signature on the result doesn't check out. */
  | 'result-signature'
  /** The loser's countersignature doesn't check out. */
  | 'countersignature';

const REASONS: Record<LedgerFailureReason, string> = {
  hash: 'Its contents do not match its hash.',
  link: 'It does not follow on from the entry before it.',
  'owner-signature': 'It is not signed by your Samizdat ID.',
  'result-signature': "The winner's signature on the result does not check out.",
  countersignature: "The loser's countersignature does not check out.",
};

export type LedgerCheck =
  | { ok: true; checked: number }
  | { ok: false; seq: number; reason: LedgerFailureReason; message: string; checked: number };

function bytes(value: Uint8Array): Uint8Array {
  return new Uint8Array(value);
}

function columnsMatch(row: LedgerRow, body: EntryBody): boolean {
  const c = entryColumns(body);
  return (
    equalBytes(bytes(row.duel_id), c.duel_id) &&
    row.outcome === c.outcome &&
    row.status === c.status &&
    equalBytes(bytes(row.opponent_pk), c.opponent_pk) &&
    row.opponent_name === c.opponent_name &&
    row.recorded_at === c.recorded_at
  );
}

/** Checks a confirmed entry's result and countersignature; returns the failure, if any. */
function checkSettlement(body: EntryBody): LedgerFailureReason | null {
  if (!body.result || !body.countersign) return 'result-signature';
  const [winner, loser] =
    body.outcome === 'win' ? [body.me, body.opponent.pk] : [body.opponent.pk, body.me];
  try {
    const result = parseEnvelopeBytes(body.result);
    if (result.type !== 'result') return 'result-signature';
    // Checked as the loser would: for this duel, naming the winner and the loser.
    checkResult(result, { duelId: body.duelId, myPublicKey: loser, opponentPublicKey: winner });
  } catch (e) {
    if (e instanceof DuelCodeError) return 'result-signature';
    throw e;
  }
  try {
    const counter = parseEnvelopeBytes(body.countersign);
    if (counter.type !== 'countersign') return 'countersignature';
    checkCountersign(counter, body.result, loser);
  } catch (e) {
    if (e instanceof DuelCodeError) return 'countersignature';
    throw e;
  }
  return null;
}

/** Checks one row given the previous entry's hash; returns the failure, if any. */
function checkRow(
  row: LedgerRow,
  expectedSeq: number,
  prev: Uint8Array,
  owner: Uint8Array,
): LedgerFailureReason | null {
  const bodyBytes = bytes(row.body);
  const hash = bytes(row.hash);
  if (!equalBytes(hashEntryBody(bodyBytes), hash)) return 'hash';
  const body = decodeEntryBody(bodyBytes);
  if (!body) return 'hash';
  if (!verify(owner, LEDGER_SIGNING_DOMAIN, hash, bytes(row.owner_sig))) return 'owner-signature';
  if (!equalBytes(body.me, owner)) return 'owner-signature';
  if (
    row.seq !== expectedSeq ||
    body.seq !== expectedSeq ||
    !equalBytes(body.prev, prev) ||
    !equalBytes(bytes(row.prev_hash), prev)
  ) {
    return 'link';
  }
  if (body.status === 'confirmed') {
    const failure = checkSettlement(body);
    if (failure) return failure;
  }
  // How an outcome edited directly in the database is caught: the listed details must be
  // the ones that were hashed and signed.
  if (!columnsMatch(row, body)) return 'hash';
  return null;
}

/**
 * Walks the ledger in order, checking each entry's hash, its link to the previous entry, the
 * owner's signature, the result and countersignature of confirmed entries, and that the
 * listed details match the signed contents. Stops at the first failure.
 */
export async function verifyLedger(db: Db, ownerPublicKey: Uint8Array): Promise<LedgerCheck> {
  const rows = await listRows(db);
  let prev: Uint8Array = GENESIS_HASH;
  for (const [i, row] of rows.entries()) {
    const reason = checkRow(row, i + 1, prev, ownerPublicKey);
    if (reason) {
      return { ok: false, seq: row.seq, reason, message: REASONS[reason], checked: i };
    }
    prev = bytes(row.hash);
  }
  return { ok: true, checked: rows.length };
}
