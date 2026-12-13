import type { Db } from '@/db/types';
import { evaluateSlots, type DeckCard } from '@/decks/resolve';
import { SLOT_IDS } from '@/decks/slots';
import type { DeckEvaluation } from '@/decks/validate';
import { getInstalledSet } from '@/sets/repository';
import { parseCardRef } from '@/sets/schema';

import type { DeckSnapshot, SetVersion } from './deck';
import { compareSets, type InstalledSetInfo, type SetComparison } from './sets';

/** What the duel screen shows for both frozen decks, resolved against installed sets. */
export interface DuelView {
  mine: DeckEvaluation<DeckCard>;
  theirs: DeckEvaluation<DeckCard>;
  /** The opponent's sets compared with what is installed here. */
  comparisons: SetComparison[];
  /** The opponent's deck breaks a deck rule for a reason other than cards not installed here. */
  opponentDeckInvalid: boolean;
}

export async function installedSetLookup(
  db: Db,
  setIds: Iterable<string>,
): Promise<(setId: string) => InstalledSetInfo | null> {
  const found = new Map<string, InstalledSetInfo>();
  for (const id of new Set(setIds)) {
    const set = await getInstalledSet(db, id);
    if (set) found.set(id, { name: set.name, version: set.version, contentHash: set.contentHash });
  }
  return (id) => found.get(id) ?? null;
}

export async function loadDuelView(
  db: Db,
  decks: { mine: DeckSnapshot; theirs: DeckSnapshot },
): Promise<DuelView> {
  const theirs = await evaluateSlots(db, decks.theirs.slots);
  const lookup = await installedSetLookup(
    db,
    decks.theirs.sets.map((s) => s.id),
  );
  return {
    mine: await evaluateSlots(db, decks.mine.slots),
    theirs,
    comparisons: compareSets(decks.theirs.sets, lookup),
    opponentDeckInvalid: SLOT_IDS.some(
      (id) => !['ok', 'missing'].includes(theirs.slots[id].status),
    ),
  };
}

/** The set a card reference needs, from a deck's exchanged set list. */
export function setForRef(deck: DeckSnapshot, ref: string): SetVersion | null {
  const parsed = parseCardRef(ref);
  return deck.sets.find((s) => s.id === parsed?.setId) ?? null;
}

export function setWarningText(c: SetComparison): string {
  const theirs = `${c.set.id} ${c.set.version}`;
  if (c.match === 'missing') {
    return `Your opponent's set ${theirs} is not installed. Their cards from it are shown as references.`;
  }
  const yours = c.installed ? `${c.installed.name} ${c.installed.version}` : 'another version';
  return `Your opponent uses ${theirs}, but you have ${yours} with different content. Card text may differ; their cards are shown from your version.`;
}
