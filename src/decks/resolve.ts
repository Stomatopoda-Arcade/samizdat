import type { Db } from '@/db/types';
import { getCard, getInstalledSet, getUniverse, type CardWithSet } from '@/sets/repository';
import { parseCardRef } from '@/sets/schema';

import { listDecks } from './repository';
import { SLOT_IDS, type Deck, type DeckSlots } from './slots';
import { evaluateDeck, type DeckEvaluation, type EvaluateOptions } from './validate';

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

/**
 * Evaluates a deck's slots against the installed library. Stored decks pass their set; duel
 * snapshots leave it out.
 */
export async function evaluateSlots(
  db: Db,
  slots: DeckSlots,
  options: EvaluateOptions = {},
): Promise<DeckEvaluation<DeckCard>> {
  const cards = await resolveRefs(
    db,
    SLOT_IDS.map((id) => slots[id]),
  );
  return evaluateDeck(slots, (ref) => cards.get(ref) ?? null, options);
}

/** A deck's set as shown: its names are null when the set is not installed. */
export interface DeckSetSummary {
  id: string;
  name: string | null;
  universeName: string | null;
}

export interface EvaluatedDeck {
  deck: Deck;
  evaluation: DeckEvaluation<DeckCard>;
  /** The deck's set, or null for a deck that has none yet. */
  set: DeckSetSummary | null;
}

export async function evaluateStoredDeck(db: Db, deck: Deck): Promise<EvaluatedDeck> {
  const evaluation = await evaluateSlots(db, deck.slots, { setId: deck.setId });
  return { deck, evaluation, set: deck.setId ? await summarizeSet(db, deck.setId) : null };
}

async function summarizeSet(db: Db, setId: string): Promise<DeckSetSummary> {
  const installed = await getInstalledSet(db, setId);
  if (!installed) return { id: setId, name: null, universeName: null };
  const universe = await getUniverse(db, installed.universeId);
  return { id: setId, name: installed.name, universeName: universe?.name ?? null };
}

/** Every deck with its evaluation against the installed library, by name. */
export async function listEvaluatedDecks(db: Db): Promise<EvaluatedDeck[]> {
  const decks = await listDecks(db);
  const evaluated: EvaluatedDeck[] = [];
  for (const deck of decks) evaluated.push(await evaluateStoredDeck(db, deck));
  return evaluated;
}
