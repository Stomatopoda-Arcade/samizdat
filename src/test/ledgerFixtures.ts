import { buildAccept, buildOffer, deriveDuelId } from '@/duel/handshake';
import { buildCountersign, buildResult } from '@/duel/settlement';
import type { NewEntry, Outcome } from '@/ledger/entry';

import { deckSnapshot } from './duelFixtures';

interface Player {
  seed: Uint8Array;
  publicKey: Uint8Array;
  displayName: string;
}

/**
 * Runs a signed handshake and, for confirmed duels, settlement between `me` and `opponent`,
 * and returns `me`'s ledger entry.
 */
export function duelEntry(
  me: Player,
  opponent: Player,
  outcome: Outcome,
  status: 'confirmed' | 'unconfirmed' = 'confirmed',
  recordedAt = 1000,
): NewEntry {
  const deck = deckSnapshot();
  const offer = buildOffer(me, deck);
  const accept = buildAccept(opponent, deck, offer);
  const duelId = deriveDuelId(offer, accept);
  const [winner, loser] = outcome === 'win' ? [me, opponent] : [opponent, me];
  const entry: NewEntry = {
    duelId,
    outcome,
    status,
    me: me.publicKey,
    opponent: { publicKey: opponent.publicKey, displayName: opponent.displayName },
    decks: { mine: deck, theirs: deck },
    offer,
    accept,
    recordedAt,
  };
  if (status === 'confirmed') {
    entry.result = buildResult(winner.seed, duelId, loser.publicKey, recordedAt);
    entry.countersign = buildCountersign(loser.seed, entry.result);
  }
  return entry;
}
