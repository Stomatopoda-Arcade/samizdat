import { hexToBytes, bytesToHex } from '@noble/hashes/utils.js';
import { z } from 'zod';

import { SLOT_IDS, type DeckSlots } from '@/decks/slots';
import { cardRef, parseCardRef } from '@/sets/schema';

/** Set content hashes are truncated to 16 bytes in payloads: plenty for an equality check. */
export const SET_HASH_LENGTH = 16;

export function bytesSchema(length: number) {
  return z
    .custom<Uint8Array>((value) => value instanceof Uint8Array)
    .refine((value) => value.length === length, `must be ${length} bytes`);
}

/** A set a deck uses, as exchanged: id, version and the first 16 bytes of its content hash in hex. */
export interface SetVersion {
  id: string;
  version: string;
  hash: string;
}

/**
 * A deck frozen for a duel: every slot's card reference plus the sets they come from. Card
 * text is not part of it; it is looked up in the installed library when shown.
 */
export interface DeckSnapshot {
  slots: DeckSlots;
  sets: SetVersion[];
}

/** The distinct sets a deck's filled slots use, in slot order. */
export function deckSetIds(slots: DeckSlots): string[] {
  const ids: string[] = [];
  for (const id of SLOT_IDS) {
    const parsed = slots[id] ? parseCardRef(slots[id]) : null;
    if (parsed && !ids.includes(parsed.setId)) ids.push(parsed.setId);
  }
  return ids;
}

/**
 * Whether a deck can be used in a free-play duel by its sets: all of its cards come from one
 * set. (It must also be complete.) Keeps every duel QR code small enough to scan reliably.
 */
export function isSingleSetDeck(slots: DeckSlots): boolean {
  return deckSetIds(slots).length === 1;
}

/** Truncates a full hex content hash to the payload's 16 bytes. */
export function truncateSetHash(contentHash: string): string {
  return contentHash.slice(0, SET_HASH_LENGTH * 2).toLowerCase();
}

/**
 * Freezes a deck whose nine slots are all filled. `lookup` gives each set's installed version
 * and full content hash.
 */
export function snapshotDeck(
  slots: DeckSlots,
  lookup: (setId: string) => { version: string; contentHash: string } | null,
): DeckSnapshot {
  const sets: SetVersion[] = [];
  for (const id of SLOT_IDS) {
    const ref = slots[id];
    const parsed = ref ? parseCardRef(ref) : null;
    if (!parsed) throw new Error(`Deck slot ${id} is empty`);
    if (sets.some((s) => s.id === parsed.setId)) continue;
    const installed = lookup(parsed.setId);
    if (!installed) throw new Error(`Set ${parsed.setId} is not installed`);
    sets.push({
      id: parsed.setId,
      version: installed.version,
      hash: truncateSetHash(installed.contentHash),
    });
  }
  return { slots: { ...slots }, sets };
}

/** The payload form: sets listed once and referenced by index, slots in the fixed order. */
export function deckSnapshotToBody(deck: DeckSnapshot): {
  sets: [string, string, Uint8Array][];
  deck: [number, string][];
} {
  const index = new Map(deck.sets.map((s, i) => [s.id, i]));
  return {
    sets: deck.sets.map((s) => [s.id, s.version, hexToBytes(s.hash)]),
    deck: SLOT_IDS.map((id) => {
      const parsed = parseCardRef(deck.slots[id] ?? '');
      const i = parsed ? index.get(parsed.setId) : undefined;
      if (!parsed || i === undefined) throw new Error(`Deck slot ${id} is not in the snapshot`);
      return [i, parsed.cardId];
    }),
  };
}

/** Reads the payload form back, or null if it is inconsistent. */
export function deckSnapshotFromBody(body: {
  sets: readonly (readonly [string, string, Uint8Array])[];
  deck: readonly (readonly [number, string])[];
}): DeckSnapshot | null {
  if (body.deck.length !== SLOT_IDS.length) return null;
  const ids = new Set(body.sets.map(([id]) => id));
  if (ids.size !== body.sets.length) return null;
  const slots = {} as DeckSlots;
  for (const [i, id] of SLOT_IDS.entries()) {
    const [setIndex, cardId] = body.deck[i];
    const set = body.sets[setIndex];
    if (!set) return null;
    const ref = cardRef(set[0], cardId);
    if (!parseCardRef(ref)) return null;
    slots[id] = ref;
  }
  return {
    slots,
    sets: body.sets.map(([id, version, hash]) => ({ id, version, hash: bytesToHex(hash) })),
  };
}

/** The slots in payload order. */
export function snapshotRefs(deck: DeckSnapshot): string[] {
  return SLOT_IDS.map((id) => deck.slots[id] ?? '');
}
