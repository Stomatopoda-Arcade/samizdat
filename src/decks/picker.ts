import type { Db } from '@/db/types';
import { foldForSearch, type SearchResult } from '@/sets/repository';
import { cardRef } from '@/sets/schema';

import { SLOT_IDS, SLOTS, type DeckSlots, type SlotId } from './slots';

export interface PickerFilters {
  /** Matches card names and tags, case-insensitively. */
  query?: string;
}

/**
 * Cards that may go in a deck slot: from the deck's set, of the slot's kind and suit (any suit
 * for the Leader), and not already used in another slot of the deck, which keeps decks
 * singleton. A deck without a set is offered nothing.
 */
export async function listEligibleCards(
  db: Db,
  setId: string | null,
  slots: DeckSlots,
  slot: SlotId,
  filters: PickerFilters = {},
): Promise<SearchResult[]> {
  if (setId === null) return [];
  const spec = SLOTS[slot];
  const used = new Set(
    SLOT_IDS.filter((id) => id !== slot)
      .map((id) => slots[id])
      .filter((ref): ref is string => ref !== null),
  );
  const where = ['c.set_id = ?', 'c.kind = ?'];
  const params: (string | number)[] = [setId, spec.kind];
  if (spec.suit) {
    where.push('c.suit = ?');
    params.push(spec.suit);
  }
  const needle = foldForSearch(filters.query?.trim() ?? '');
  if (needle) {
    where.push('(instr(c.name_folded, ?) > 0 OR instr(c.tags_text, ?) > 0)');
    params.push(needle, needle);
  }
  const rows = await db.getAllAsync<SearchResult>(
    `SELECT c.set_id AS setId, c.card_id AS cardId, c.name, c.kind, c.suit,
            s.name AS setName, s.universe_id AS universeId, u.name AS universeName
       FROM cards c JOIN sets s ON s.id = c.set_id JOIN universes u ON u.id = s.universe_id
      WHERE ${where.join(' AND ')}
      ORDER BY c.name_folded, s.name COLLATE NOCASE, c.card_id`,
    ...params,
  );
  return rows.filter((row) => !used.has(cardRef(row.setId, row.cardId)));
}
