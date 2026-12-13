/// <reference types="node" />
import { webcrypto } from 'node:crypto';

import { publicKeyFromSeed } from '@/crypto/sign';
import { SLOT_IDS, type DeckSlots } from '@/decks/slots';

import type { DeckSnapshot } from '@/duel/deck';

export function newSeed(): Uint8Array {
  return webcrypto.getRandomValues(new Uint8Array(32));
}

export function player(displayName: string) {
  const seed = newSeed();
  return { seed, displayName, publicKey: publicKeyFromSeed(seed) };
}

const SET_VERSIONS: Record<string, { version: string; hash: string }> = {
  'test.set': { version: '1.0.0', hash: 'aa'.repeat(16) },
  'other.set': { version: '2.1.0', hash: 'bb'.repeat(16) },
};

function refs(setId: string): Record<(typeof SLOT_IDS)[number], string> {
  return {
    leader: `${setId}/spades-character-2`,
    spades: `${setId}/spades-character-1`,
    hearts: `${setId}/hearts-character-1`,
    diamonds: `${setId}/diamonds-character-1`,
    clubs: `${setId}/clubs-character-1`,
    aceSpades: `${setId}/spades-ace`,
    aceHearts: `${setId}/hearts-ace`,
    aceDiamonds: `${setId}/diamonds-ace`,
    aceClubs: `${setId}/clubs-ace`,
  };
}

/** A complete single-set deck snapshot from `test.set`, or from `setId`. */
export function deckSnapshot(
  overrides: Partial<DeckSlots> = {},
  setId: keyof typeof SET_VERSIONS = 'test.set',
): DeckSnapshot {
  return {
    slots: { ...refs(setId), ...overrides },
    sets: [{ id: setId, ...SET_VERSIONS[setId] }],
  };
}

/** A deck snapshot mixing two sets, which can't be used in a duel. */
export function mixedDeckSnapshot(): DeckSnapshot {
  return {
    slots: { ...refs('test.set'), clubs: 'other.set/clubs-character-1' },
    sets: [
      { id: 'test.set', ...SET_VERSIONS['test.set'] },
      { id: 'other.set', ...SET_VERSIONS['other.set'] },
    ],
  };
}
