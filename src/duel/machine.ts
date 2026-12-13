import { publicKeyFromSeed } from '@/crypto/sign';
import type { Db } from '@/db/types';
import type { Outcome } from '@/ledger/entry';
import { FRESH_COUNTERS } from '@/counters/model';
import { saveCounters } from '@/counters/repository';
import { appendEntry, type StoredEntry } from '@/ledger/repository';

import type { DeckSnapshot } from './deck';
import { parseEnvelopeBytes } from './envelope';
import {
  buildAccept,
  buildOffer,
  deriveDuelId,
  parseAccept,
  parseOffer,
  type Signer,
} from './handshake';
import { buildCountersign, buildResult, parseCountersign, parseResult } from './settlement';

/**
 * The duel lifecycle on one phone, persisted to the single-row `active_duel` table:
 *
 *   host:   idle → hosting(offer) → active
 *   joiner: idle → active (showing the accept)
 *   winner: active → awaiting-countersign(result) → idle, recording a confirmed win
 *   loser:  active → confirming(result) → idle, recording a confirmed loss
 *           confirming → active, when the loser declines
 *   any started duel → idle by abandoning (no entry), or by recording it unconfirmed (entry)
 */

export type DuelRole = 'host' | 'joiner';
export type DuelState = 'hosting' | 'active' | 'awaiting-countersign' | 'confirming';

export interface Opponent {
  publicKey: Uint8Array;
  displayName: string;
}

interface Common {
  role: DuelRole;
  /** The name of the deck this player chose, when the duel started. */
  deckName: string;
  /** This player's deck, frozen at the handshake. */
  mine: DeckSnapshot;
  offer: Uint8Array;
  startedAt: number;
}

export interface HostingDuel extends Common {
  state: 'hosting';
  role: 'host';
}

export interface StartedDuel extends Common {
  state: 'active' | 'awaiting-countersign' | 'confirming';
  theirs: DeckSnapshot;
  opponent: Opponent;
  accept: Uint8Array;
  duelId: Uint8Array;
  /** The result: this player's own while awaiting a countersignature, the winner's while confirming. */
  result: Uint8Array | null;
}

export type ActiveDuel = HostingDuel | StartedDuel;

/** An action that doesn't fit the duel's current state. */
export class DuelStateError extends Error {
  override name = 'DuelStateError';
}

interface Row {
  state: DuelState;
  role: DuelRole;
  deck_name: string;
  my_deck_json: string;
  their_deck_json: string | null;
  offer: Uint8Array;
  accept: Uint8Array | null;
  result: Uint8Array | null;
  started_at: number;
}

/** The signer of an already verified payload, read back from stored bytes. */
function partyOf(bytes: Uint8Array): Opponent {
  const body = parseEnvelopeBytes(bytes).body as { pk: Uint8Array; name: string };
  return { publicKey: body.pk, displayName: body.name };
}

function toDuel(row: Row): ActiveDuel {
  const common = {
    deckName: row.deck_name,
    mine: JSON.parse(row.my_deck_json) as DeckSnapshot,
    offer: new Uint8Array(row.offer),
    startedAt: row.started_at,
  };
  if (row.state === 'hosting') return { ...common, state: 'hosting', role: 'host' };
  const accept = new Uint8Array(row.accept!);
  return {
    ...common,
    state: row.state,
    role: row.role,
    theirs: JSON.parse(row.their_deck_json!) as DeckSnapshot,
    // The host's opponent signed the accept; the joiner's signed the offer.
    opponent: partyOf(row.role === 'host' ? accept : common.offer),
    accept,
    duelId: deriveDuelId(common.offer, accept),
    result: row.result ? new Uint8Array(row.result) : null,
  };
}

export async function loadDuel(db: Db): Promise<ActiveDuel | null> {
  const row = await db.getFirstAsync<Row>('SELECT * FROM active_duel WHERE id = 1');
  return row ? toDuel(row) : null;
}

async function insertDuel(db: Db, duel: ActiveDuel): Promise<void> {
  const started = duel.state === 'hosting' ? null : duel;
  await db.runAsync(
    `INSERT INTO active_duel (id, state, role, deck_name, my_deck_json, their_deck_json, offer,
       accept, result, started_at)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    duel.state,
    duel.role,
    duel.deckName,
    JSON.stringify(duel.mine),
    started ? JSON.stringify(started.theirs) : null,
    duel.offer,
    started?.accept ?? null,
    started?.result ?? null,
    duel.startedAt,
  );
}

async function requireIdle(db: Db): Promise<void> {
  if (await loadDuel(db)) {
    throw new DuelStateError('Finish or abandon the current duel before starting another.');
  }
}

type DuelIn<S extends DuelState> = S extends 'hosting' ? HostingDuel : StartedDuel;

async function expectState<S extends DuelState>(db: Db, states: readonly S[]): Promise<DuelIn<S>> {
  const duel = await loadDuel(db);
  if (!duel) throw new DuelStateError('There is no duel in progress.');
  if (!(states as readonly DuelState[]).includes(duel.state)) {
    throw new DuelStateError(`The duel is ${duel.state}, which doesn't allow this.`);
  }
  return duel as DuelIn<S>;
}

async function setState(
  db: Db,
  state: DuelState,
  fields: { accept?: Uint8Array; theirDeck?: DeckSnapshot; result?: Uint8Array | null } = {},
): Promise<void> {
  const sets = ['state = ?'];
  const params: (string | Uint8Array | null)[] = [state];
  if (fields.accept) {
    sets.push('accept = ?');
    params.push(fields.accept);
  }
  if (fields.theirDeck) {
    sets.push('their_deck_json = ?');
    params.push(JSON.stringify(fields.theirDeck));
  }
  if (fields.result !== undefined) {
    sets.push('result = ?');
    params.push(fields.result);
  }
  await db.runAsync(`UPDATE active_duel SET ${sets.join(', ')} WHERE id = 1`, ...params);
}

async function clearDuel(db: Db): Promise<void> {
  await db.runAsync('DELETE FROM active_duel');
}

/** Starts hosting: signs an offer for the chosen deck. Returns the offer bytes to show. */
export async function hostDuel(
  db: Db,
  signer: Signer,
  deckName: string,
  mine: DeckSnapshot,
  now = Date.now(),
): Promise<HostingDuel> {
  await requireIdle(db);
  const duel: HostingDuel = {
    state: 'hosting',
    role: 'host',
    deckName,
    mine,
    offer: buildOffer(signer, mine),
    startedAt: now,
  };
  await insertDuel(db, duel);
  return duel;
}

/** Stops hosting before the handshake completes. Leaves no duel and no entry. */
export async function cancelHosting(db: Db): Promise<void> {
  await expectState(db, ['hosting']);
  await clearDuel(db);
}

/**
 * Joins by answering a scanned offer: checks it, signs an accept and starts the duel on this
 * phone. Throws `DuelCodeError` for a code that can't be used, leaving the phone idle.
 */
export async function joinDuel(
  db: Db,
  signer: Signer,
  deckName: string,
  mine: DeckSnapshot,
  offerText: string,
  now = Date.now(),
): Promise<StartedDuel> {
  await requireIdle(db);
  const offer = parseOffer(offerText, publicKeyFromSeed(signer.seed));
  const accept = buildAccept(signer, mine, offer.envelope.bytes);
  const duel: StartedDuel = {
    state: 'active',
    role: 'joiner',
    deckName,
    mine,
    theirs: offer.party.deck,
    opponent: { publicKey: offer.party.publicKey, displayName: offer.party.displayName },
    offer: offer.envelope.bytes,
    accept,
    duelId: deriveDuelId(offer.envelope.bytes, accept),
    result: null,
    startedAt: now,
  };
  await insertDuel(db, duel);
  // A new duel starts with fresh play counters.
  await saveCounters(db, FRESH_COUNTERS);
  return duel;
}

/** The host scans the joiner's accept, which must answer the current offer. */
export async function completeHandshake(
  db: Db,
  myPublicKey: Uint8Array,
  acceptText: string,
): Promise<StartedDuel> {
  const duel = await expectState(db, ['hosting']);
  const accept = parseAccept(acceptText, duel.offer, myPublicKey);
  await setState(db, 'active', { accept: accept.envelope.bytes, theirDeck: accept.party.deck });
  // A new duel starts with fresh play counters.
  await saveCounters(db, FRESH_COUNTERS);
  return (await loadDuel(db)) as StartedDuel;
}

/** The winner declares the win and gets a signed result to show. Idempotent while waiting. */
export async function declareWin(db: Db, seed: Uint8Array, now = Date.now()): Promise<StartedDuel> {
  const duel = await expectState(db, ['active', 'awaiting-countersign']);
  if (duel.state === 'awaiting-countersign') return duel;
  const result = buildResult(seed, duel.duelId, duel.opponent.publicKey, now);
  await setState(db, 'awaiting-countersign', { result });
  return (await loadDuel(db)) as StartedDuel;
}

/** The loser scans the winner's result and is asked to confirm it. */
export async function scanResult(
  db: Db,
  myPublicKey: Uint8Array,
  resultText: string,
): Promise<StartedDuel> {
  const duel = await expectState(db, ['active']);
  const { envelope } = parseResult(resultText, {
    duelId: duel.duelId,
    myPublicKey,
    opponentPublicKey: duel.opponent.publicKey,
  });
  await setState(db, 'confirming', { result: envelope.bytes });
  return (await loadDuel(db)) as StartedDuel;
}

/** The loser declines the scanned result: nothing is recorded and the duel continues. */
export async function declineResult(db: Db): Promise<void> {
  await expectState(db, ['confirming']);
  await setState(db, 'active', { result: null });
}

function baseEntry(duel: StartedDuel, me: Uint8Array, recordedAt: number) {
  return {
    duelId: duel.duelId,
    me,
    opponent: duel.opponent,
    decks: { mine: duel.mine, theirs: duel.theirs },
    offer: duel.offer,
    accept: duel.accept,
    recordedAt,
  };
}

/**
 * The loser confirms: countersigns the result, records a confirmed loss and ends the duel, all
 * at once. The countersignature to show is kept in the entry, so it can be shown again.
 */
export async function confirmLoss(
  db: Db,
  seed: Uint8Array,
  now = Date.now(),
): Promise<{ entry: StoredEntry; countersign: Uint8Array }> {
  const duel = await expectState(db, ['confirming']);
  const result = duel.result!;
  const countersign = buildCountersign(seed, result);
  const entry = await appendEntry(
    db,
    seed,
    {
      ...baseEntry(duel, publicKeyFromSeed(seed), now),
      outcome: 'loss',
      status: 'confirmed',
      result,
      countersign,
    },
    clearDuel,
  );
  return { entry, countersign };
}

/** The winner scans the loser's countersignature: records a confirmed win and ends the duel. */
export async function scanCountersign(
  db: Db,
  seed: Uint8Array,
  countersignText: string,
  now = Date.now(),
): Promise<StoredEntry> {
  const duel = await expectState(db, ['awaiting-countersign']);
  const result = duel.result!;
  const countersign = parseCountersign(countersignText, result, duel.opponent.publicKey);
  return appendEntry(
    db,
    seed,
    {
      ...baseEntry(duel, publicKeyFromSeed(seed), now),
      outcome: 'win',
      status: 'confirmed',
      result,
      countersign: countersign.bytes,
    },
    clearDuel,
  );
}

/**
 * Ends the duel with an unconfirmed entry for the stated outcome, carrying only this player's
 * own signatures: a result is kept only when this player signed it as the winner.
 */
export async function recordUnconfirmed(
  db: Db,
  seed: Uint8Array,
  outcome: Outcome,
  now = Date.now(),
): Promise<StoredEntry> {
  const duel = await expectState(db, ['active', 'awaiting-countersign', 'confirming']);
  const ownResult = outcome === 'win' && duel.state === 'awaiting-countersign' ? duel.result : null;
  return appendEntry(
    db,
    seed,
    {
      ...baseEntry(duel, publicKeyFromSeed(seed), now),
      outcome,
      status: 'unconfirmed',
      ...(ownResult ? { result: ownResult } : {}),
    },
    clearDuel,
  );
}

/** Ends the duel on this phone without a ledger entry. */
export async function abandonDuel(db: Db): Promise<void> {
  await expectState(db, ['hosting', 'active', 'awaiting-countersign', 'confirming']);
  await clearDuel(db);
}
