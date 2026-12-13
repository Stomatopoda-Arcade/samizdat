import type { Db } from '@/db/types';
import { getCard, type CardWithSet } from '@/sets/repository';
import { parseCardRef } from '@/sets/schema';

import { listDecks } from './repository';
import { SLOT_IDS, type Deck, type DeckSlots } from './slots';
import { evaluateDeck, type DeckEvaluation } from './validate';

export type DeckCard = CardWithSet;

/** Looks up each reference in the installed library. References not installed are left out. */
export async function resolveRefs(
  db: Db,
  refs: Iterable<string | null>,
): Promise<Map<string, DeckCard>> {
  const found = new Map<string, DeckCard>();
  for (const ref of new Set(refs)) {
    const parsed = ref ? parseCardRef(ref) : null;
    if (!ref || !parsed) continue;
    const card = await getCard(db, parsed.setId, parsed.cardId);
    if (card) found.set(ref, card);
  }
  return found;
}

/** Evaluates a deck's slots against the installed library. */
export async function evaluateSlots(db: Db, slots: DeckSlots): Promise<DeckEvaluation<DeckCard>> {
  const cards = await resolveRefs(
    db,
    SLOT_IDS.map((id) => slots[id]),
  );
  return evaluateDeck(slots, (ref) => cards.get(ref) ?? null);
}

export interface EvaluatedDeck {
  deck: Deck;
  evaluation: DeckEvaluation<DeckCard>;
  /** The universes of the deck's installed cards, by name. */
  universes: { id: string; name: string }[];
}

export async function evaluateStoredDeck(db: Db, deck: Deck): Promise<EvaluatedDeck> {
  const evaluation = await evaluateSlots(db, deck.slots);
  const universes = new Map<string, string>();
  for (const id of SLOT_IDS) {
    const card = evaluation.slots[id].resolved;
    if (card) universes.set(card.universeId, card.universeName);
  }
  return {
    deck,
    evaluation,
    universes: [...universes]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
  };
}

/** Every deck with its evaluation against the installed library, by name. */
export async function listEvaluatedDecks(db: Db): Promise<EvaluatedDeck[]> {
  const decks = await listDecks(db);
  const evaluated: EvaluatedDeck[] = [];
  for (const deck of decks) evaluated.push(await evaluateStoredDeck(db, deck));
  return evaluated;
}
