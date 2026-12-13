import type { CardKind, Suit } from '@/sets/schema';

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

export interface Deck {
  id: string;
  name: string;
  slots: DeckSlots;
  createdAt: number;
  updatedAt: number;
}
