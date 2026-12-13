import type { DeckSetSummary } from '@/decks/resolve';
import { SLOTS, type SlotId } from '@/decks/slots';
import type { SlotStatus } from '@/decks/validate';

import { SUIT_LABEL, SUIT_SYMBOL } from '../card/suits';

export function slotLabel(slot: SlotId): string {
  const { kind, suit } = SLOTS[slot];
  if (!suit) return 'Leader';
  return `${SUIT_SYMBOL[suit]} ${SUIT_LABEL[suit]} ${kind === 'ace' ? 'Ace' : 'Character'}`;
}

/** What is wrong with a slot, or null when it is fine. */
export function slotProblem(status: SlotStatus, ref: string | null): string | null {
  switch (status) {
    case 'ok':
      return null;
    case 'empty':
      return 'Empty';
    case 'wrong-set':
      return `Wrong set: ${ref} is not from this deck's set`;
    case 'missing':
      return `Missing: ${ref} is not installed`;
    case 'wrong-kind':
      return 'Wrong kind of card for this slot';
    case 'wrong-suit':
      return 'Wrong suit for this slot';
    case 'duplicate':
      return 'Used in more than one slot';
  }
}

/** A deck's set as `Set · Universe`, or its id when it is not installed. */
export function deckSetLabel(set: DeckSetSummary | null): string {
  if (!set) return 'No set chosen';
  if (set.name === null) return `${set.id} (not installed)`;
  return set.universeName ? `${set.name} · ${set.universeName}` : set.name;
}
