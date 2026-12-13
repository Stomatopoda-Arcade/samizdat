import type { Db } from '@/db/types';
import { foldForSearch, type SearchResult } from '@/sets/repository';
import { cardRef } from '@/sets/schema';

import { SLOT_IDS, SLOTS, type DeckSlots, type SlotId } from './slots';

export interface PickerFilters {
  universeId?: string | null;
  setId?: string | null;
  /** Matches card names and tags, case-insensitively. */
  query?: string;
}

/**
 * Cards that may go in a deck slot: the slot's kind, its suit (any suit for the Leader), and
 * not already used in another slot of the deck, which keeps decks singleton.
 */
export async function listEligibleCards(
  db: Db,
  slots: DeckSlots,
  slot: SlotId,
  filters: PickerFilters = {},
): Promise<SearchResult[]> {
  const spec = SLOTS[slot];
  const used = new Set(
    SLOT_IDS.filter((id) => id !== slot)
      .map((id) => slots[id])
      .filter((ref): ref is string => ref !== null),
  );
  const where = ['c.kind = ?'];
  const params: (string | number)[] = [spec.kind];
  if (spec.suit) {
    where.push('c.suit = ?');
    params.push(spec.suit);
  }
  if (filters.universeId) {
    where.push('s.universe_id = ?');
    params.push(filters.universeId);
  }
  if (filters.setId) {
    where.push('c.set_id = ?');
    params.push(filters.setId);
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
