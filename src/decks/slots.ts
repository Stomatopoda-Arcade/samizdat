import { parseCardRef, type CardKind, type Suit } from '@/sets/schema';

/** The nine slots of a deck, in display order. */
export const SLOT_IDS = [
  'leader',
  'spades',
  'hearts',
  'diamonds',
  'clubs',
  'aceSpades',
  'aceHearts',
  'aceDiamonds',
  'aceClubs',
] as const;
export type SlotId = (typeof SLOT_IDS)[number];

export interface SlotSpec {
  kind: CardKind;
  /** The suit the card must have, or null for the Leader, which may be any suit. */
  suit: Suit | null;
}

export const SLOTS: Record<SlotId, SlotSpec> = {
  leader: { kind: 'character', suit: null },
  spades: { kind: 'character', suit: 'spades' },
  hearts: { kind: 'character', suit: 'hearts' },
  diamonds: { kind: 'character', suit: 'diamonds' },
  clubs: { kind: 'character', suit: 'clubs' },
  aceSpades: { kind: 'ace', suit: 'spades' },
  aceHearts: { kind: 'ace', suit: 'hearts' },
  aceDiamonds: { kind: 'ace', suit: 'diamonds' },
  aceClubs: { kind: 'ace', suit: 'clubs' },
};

export const CHARACTER_SLOT: Record<Suit, SlotId> = {
  spades: 'spades',
  hearts: 'hearts',
  diamonds: 'diamonds',
  clubs: 'clubs',
};

export const ACE_SLOT: Record<Suit, SlotId> = {
  spades: 'aceSpades',
  hearts: 'aceHearts',
  diamonds: 'aceDiamonds',
  clubs: 'aceClubs',
};

export function isSlotId(value: string): value is SlotId {
  return (SLOT_IDS as readonly string[]).includes(value);
}

/** Each slot's card reference (`setId/cardId`), or null when the slot is empty. */
export type DeckSlots = Record<SlotId, string | null>;

export function emptySlots(): DeckSlots {
  return Object.fromEntries(SLOT_IDS.map((id) => [id, null])) as DeckSlots;
}

/**
 * The set a deck saved before decks had a set belongs to: the set used by the most filled
 * slots, ties going to the earliest slot in `SLOT_IDS` order (so the Leader wins a tie).
 * Null when no slot holds a card reference.
 */
export function inferDeckSet(slots: DeckSlots): string | null {
  const counts = new Map<string, number>();
  const order: string[] = [];
  for (const id of SLOT_IDS) {
    const parsed = slots[id] ? parseCardRef(slots[id]) : null;
    if (!parsed) continue;
    if (!counts.has(parsed.setId)) order.push(parsed.setId);
    counts.set(parsed.setId, (counts.get(parsed.setId) ?? 0) + 1);
  }
  let best: string | null = null;
  for (const setId of order) {
    if (best === null || counts.get(setId)! > counts.get(best)!) best = setId;
  }
  return best;
}

export interface Deck {
  id: string;
  name: string;
  /** The set all of the deck's cards come from; null only for an empty deck saved before decks had a set. */
  setId: string | null;
  slots: DeckSlots;
  createdAt: number;
  updatedAt: number;
}
