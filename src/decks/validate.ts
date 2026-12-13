import { parseCardRef, type Card } from '@/sets/schema';

import { SLOT_IDS, SLOTS, type DeckSlots, type SlotId } from './slots';

export type SlotStatus =
  /** Holds an installed card that fits the slot. */
  | 'ok'
  /** Nothing chosen yet. */
  | 'empty'
  /** The card is from a set other than the deck's (checked before whether it is installed). */
  | 'wrong-set'
  /** The referenced card is not installed (its set was removed, or an upgrade dropped it). */
  | 'missing'
  /** A Character in an Ace slot, or an Ace in a Character slot. */
  | 'wrong-kind'
  /** A suit slot holding a card of another suit. */
  | 'wrong-suit'
  /** The same card is in more than one slot of the deck. */
  | 'duplicate';

export interface SlotResult<T> {
  slot: SlotId;
  /** The slot's card reference, also kept when the card is missing so it can be shown. */
  ref: string | null;
  status: SlotStatus;
  /** The resolved card, or null when the slot is empty or the card is missing. */
  resolved: T | null;
}

export interface DeckEvaluation<T> {
  slots: Record<SlotId, SlotResult<T>>;
  /**
   * All nine slots hold installed cards that satisfy the composition and singleton rules, and,
   * when a deck set is checked, come from that set.
   */
  complete: boolean;
}

export interface EvaluateOptions {
  /**
   * The set the deck belongs to. When given, a card from any other set is `wrong-set`, and a
   * deck whose set is null is never complete. Left out for duel snapshots, which are checked
   * against the sets they list instead.
   */
  setId?: string | null;
}

/**
 * Checks a deck against the composition and singleton rules, and its set when one is given.
 * Pure: `resolve` looks a card reference up (in the installed library, or in an opponent's
 * loadout) and returns null when it is not available.
 */
export function evaluateDeck<T extends { card: Pick<Card, 'kind' | 'suit'> }>(
  slots: DeckSlots,
  resolve: (ref: string) => T | null,
  options: EvaluateOptions = {},
): DeckEvaluation<T> {
  const checkSet = options.setId !== undefined;
  const uses = new Map<string, number>();
  for (const id of SLOT_IDS) {
    const ref = slots[id];
    if (ref) uses.set(ref, (uses.get(ref) ?? 0) + 1);
  }

  const results = {} as Record<SlotId, SlotResult<T>>;
  for (const id of SLOT_IDS) {
    const ref = slots[id];
    const spec = SLOTS[id];
    const resolved = ref ? resolve(ref) : null;
    let status: SlotStatus;
    if (!ref) status = 'empty';
    else if (checkSet && parseCardRef(ref)?.setId !== options.setId) status = 'wrong-set';
    else if (!resolved) status = 'missing';
    else if (resolved.card.kind !== spec.kind) status = 'wrong-kind';
    else if (spec.suit && resolved.card.suit !== spec.suit) status = 'wrong-suit';
    else if ((uses.get(ref) ?? 0) > 1) status = 'duplicate';
    else status = 'ok';
    results[id] = { slot: id, ref, status, resolved };
  }

  return {
    slots: results,
    complete:
      (!checkSet || options.setId !== null) && SLOT_IDS.every((id) => results[id].status === 'ok'),
  };
}
