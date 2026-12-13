import { useCountersStore } from '@/counters/store';
import { getDb, type Db } from '@/db';
import { getDeck } from '@/decks/repository';
import { evaluateStoredDeck } from '@/decks/resolve';
import { loadSigningSeed } from '@/identity/service';
import { useIdentityStore } from '@/identity/store';
import type { Outcome } from '@/ledger/entry';
import { useLedgerStore } from '@/ledger/store';
import { parseCardRef } from '@/sets/schema';

import { snapshotDeck, type DeckSnapshot } from './deck';
import { duelDeckProblem } from './eligibility';
import {
  abandonDuel,
  cancelHosting,
  completeHandshake,
  confirmLoss,
  declareWin,
  declineResult,
  hostDuel,
  joinDuel,
  loadDuel,
  recordUnconfirmed,
  scanCountersign,
  scanResult,
} from './machine';
import { useDuelStore } from './store';
import { installedSetLookup } from './view';

/**
 * The Duel and Ledger screens' actions: each runs a state machine step against the app
 * database with the device's identity, then refreshes the stores screens read from.
 */

function me() {
  const identity = useIdentityStore.getState().identity;
  if (!identity) throw new Error('No Samizdat ID on this device.');
  return identity;
}

async function signer(db: Db) {
  const identity = me();
  return { seed: await loadSigningSeed(db), displayName: identity.displayName };
}

async function refresh(db: Db) {
  useDuelStore.getState().setDuel(await loadDuel(db));
}

/** Reloads the active duel, e.g. when the Duel tab gains focus. */
export async function refreshDuel(): Promise<void> {
  await useDuelStore.getState().load();
}

/** Freezes a stored deck for a duel, checking it is complete and single-set. */
export async function snapshotStoredDeck(
  db: Db,
  deckId: string,
): Promise<{ name: string; snapshot: DeckSnapshot }> {
  const deck = await getDeck(db, deckId);
  if (!deck) throw new Error('This deck no longer exists.');
  const { evaluation } = await evaluateStoredDeck(db, deck);
  const problem = duelDeckProblem(evaluation);
  if (problem) throw new Error(problem);
  const setIds = Object.values(deck.slots).flatMap((ref) => {
    const parsed = ref ? parseCardRef(ref) : null;
    return parsed ? [parsed.setId] : [];
  });
  const lookup = await installedSetLookup(db, setIds);
  return { name: deck.name, snapshot: snapshotDeck(deck.slots, lookup) };
}

export async function startHosting(deckId: string): Promise<void> {
  const db = await getDb();
  const { name, snapshot } = await snapshotStoredDeck(db, deckId);
  await hostDuel(db, await signer(db), name, snapshot);
  await refresh(db);
}

export async function cancelHostingDuel(): Promise<void> {
  const db = await getDb();
  await cancelHosting(db);
  await refresh(db);
}

/** The joiner's scan of the host's offer. Throws `DuelCodeError` for codes that can't be used. */
export async function joinWithOffer(deckId: string, offerText: string): Promise<void> {
  const db = await getDb();
  const { name, snapshot } = await snapshotStoredDeck(db, deckId);
  await joinDuel(db, await signer(db), name, snapshot, offerText);
  await refresh(db);
  // Joining reset the counters.
  await useCountersStore.getState().load();
}

/** The host's scan of the joiner's accept. */
export async function scanAccept(acceptText: string): Promise<void> {
  const db = await getDb();
  await completeHandshake(db, me().publicKey, acceptText);
  await refresh(db);
  // Completing the handshake reset the counters.
  await useCountersStore.getState().load();
}

export async function declareMyWin(): Promise<void> {
  const db = await getDb();
  await declareWin(db, (await signer(db)).seed);
  await refresh(db);
}

/** The loser's scan of the winner's result. */
export async function scanTheirResult(resultText: string): Promise<void> {
  const db = await getDb();
  await scanResult(db, me().publicKey, resultText);
  await refresh(db);
}

export async function declineTheirResult(): Promise<void> {
  const db = await getDb();
  await declineResult(db);
  await refresh(db);
}

/** Records the confirmed loss and returns its ledger entry number, to show the countersignature. */
export async function confirmMyLoss(): Promise<number> {
  const db = await getDb();
  const { entry } = await confirmLoss(db, (await signer(db)).seed);
  useLedgerStore.getState().bump();
  useDuelStore.getState().setNotice(`Confirmed loss recorded against ${entry.body.opponent.name}.`);
  await refresh(db);
  return entry.seq;
}

/** The winner's scan of the loser's countersignature. */
export async function scanTheirCountersign(text: string): Promise<void> {
  const db = await getDb();
  const entry = await scanCountersign(db, (await signer(db)).seed, text);
  useLedgerStore.getState().bump();
  useDuelStore.getState().setNotice(`Confirmed win recorded against ${entry.body.opponent.name}.`);
  await refresh(db);
}

export async function recordUnconfirmedOutcome(outcome: Outcome): Promise<void> {
  const db = await getDb();
  const entry = await recordUnconfirmed(db, (await signer(db)).seed, outcome);
  useLedgerStore.getState().bump();
  useDuelStore
    .getState()
    .setNotice(`Unconfirmed ${outcome} recorded against ${entry.body.opponent.name}.`);
  await refresh(db);
}

export async function abandonActiveDuel(): Promise<void> {
  const db = await getDb();
  await abandonDuel(db);
  await refresh(db);
}
