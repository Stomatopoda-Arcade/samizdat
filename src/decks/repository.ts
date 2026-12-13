import { randomUUID } from 'expo-crypto';

import type { Db } from '@/db/types';
import { manifestCards } from '@/sets/repository';
import { parseCardRef, setOrUniverseId, type SetManifest } from '@/sets/schema';

import { checkDeckName, duplicateDeckName, newDeckName } from './name';
import { emptySlots, SLOT_IDS, type Deck, type SlotId } from './slots';

/** The `decks` column holding each slot's card reference. */
const SLOT_COLUMN: Record<SlotId, string> = {
  leader: 'leader_ref',
  spades: 'spades_ref',
  hearts: 'hearts_ref',
  diamonds: 'diamonds_ref',
  clubs: 'clubs_ref',
  aceSpades: 'ace_spades_ref',
  aceHearts: 'ace_hearts_ref',
  aceDiamonds: 'ace_diamonds_ref',
  aceClubs: 'ace_clubs_ref',
};

const SLOT_COLUMNS = SLOT_IDS.map((id) => SLOT_COLUMN[id]);

type DeckRow = {
  id: string;
  name: string;
  set_id: string | null;
  created_at: number;
  updated_at: number;
} & Record<string, string | number | null>;

function toDeck(row: DeckRow): Deck {
  const slots = emptySlots();
  for (const id of SLOT_IDS) slots[id] = (row[SLOT_COLUMN[id]] as string | null) ?? null;
  return {
    id: row.id,
    name: row.name,
    setId: row.set_id ?? null,
    slots,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validName(input: string): string {
  const result = checkDeckName(input);
  if (!result.ok) throw new Error(result.error);
  return result.name;
}

function validSetId(setId: string): string {
  if (!setOrUniverseId.safeParse(setId).success) throw new Error(`Not a set id: ${setId}`);
  return setId;
}

function validRef(ref: string | null): string | null {
  if (ref !== null && !parseCardRef(ref)) throw new Error(`Not a card reference: ${ref}`);
  return ref;
}

/** Writes a whole deck row. Used for new decks, copies and restored backups. */
export async function insertDeck(db: Db, deck: Deck): Promise<void> {
  await db.runAsync(
    `INSERT INTO decks (id, name, set_id, ${SLOT_COLUMNS.join(', ')}, created_at, updated_at)
     VALUES (?, ?, ?, ${SLOT_COLUMNS.map(() => '?').join(', ')}, ?, ?)`,
    deck.id,
    deck.name,
    deck.setId,
    ...SLOT_IDS.map((id) => deck.slots[id]),
    deck.createdAt,
    deck.updatedAt,
  );
}

/** Creates an empty deck belonging to the set. */
export async function createDeck(
  db: Db,
  name: string,
  setId: string,
  now = Date.now(),
): Promise<Deck> {
  const deck: Deck = {
    id: randomUUID(),
    name: validName(name),
    setId: validSetId(setId),
    slots: emptySlots(),
    createdAt: now,
    updatedAt: now,
  };
  await insertDeck(db, deck);
  return deck;
}

/** Creates an empty deck of the set named `New deck`, numbered if that name is taken. */
export async function createUntitledDeck(db: Db, setId: string, now = Date.now()): Promise<Deck> {
  return createDeck(db, newDeckName(await deckNames(db)), setId, now);
}

async function deckNames(db: Db): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>('SELECT name FROM decks');
  return rows.map((row) => row.name);
}

export async function getDeck(db: Db, id: string): Promise<Deck | null> {
  const row = await db.getFirstAsync<DeckRow>('SELECT * FROM decks WHERE id = ?', id);
  return row ? toDeck(row) : null;
}

/** Every deck, by name. */
export async function listDecks(db: Db): Promise<Deck[]> {
  const rows = await db.getAllAsync<DeckRow>(
    'SELECT * FROM decks ORDER BY name COLLATE NOCASE, created_at, id',
  );
  return rows.map(toDeck);
}

async function requireChange(result: Promise<{ changes: number }>, id: string): Promise<void> {
  if ((await result).changes === 0) throw new Error(`No deck with id ${id}`);
}

/**
 * Puts a card reference in a slot, or empties it with null. Saved immediately. A card must
 * come from the deck's set; a deck without a set takes no cards until it is given one.
 */
export async function updateSlot(
  db: Db,
  id: string,
  slot: SlotId,
  ref: string | null,
  now = Date.now(),
): Promise<void> {
  const parsed = validRef(ref) ? parseCardRef(ref!) : null;
  if (parsed) {
    const row = await db.getFirstAsync<{ set_id: string | null }>(
      'SELECT set_id FROM decks WHERE id = ?',
      id,
    );
    if (!row) throw new Error(`No deck with id ${id}`);
    if (row.set_id === null) throw new Error('Choose a set for this deck before adding cards.');
    if (parsed.setId !== row.set_id) {
      throw new Error(`${ref} is not from this deck's set (${row.set_id}).`);
    }
  }
  await requireChange(
    db.runAsync(
      `UPDATE decks SET ${SLOT_COLUMN[slot]} = ?, updated_at = ? WHERE id = ?`,
      ref,
      now,
      id,
    ),
    id,
  );
}

export async function renameDeck(
  db: Db,
  id: string,
  name: string,
  now = Date.now(),
): Promise<void> {
  await requireChange(
    db.runAsync('UPDATE decks SET name = ?, updated_at = ? WHERE id = ?', validName(name), now, id),
    id,
  );
}

/** Gives a deck a new set and empties all nine slots, whose cards came from the old set. */
export async function setDeckSet(
  db: Db,
  id: string,
  setId: string,
  now = Date.now(),
): Promise<void> {
  await requireChange(
    db.runAsync(
      `UPDATE decks SET set_id = ?, ${SLOT_COLUMNS.map((c) => `${c} = NULL`).join(', ')},
              updated_at = ?
        WHERE id = ?`,
      validSetId(setId),
      now,
      id,
    ),
    id,
  );
}

/** Copies a deck's set and slots into a new deck named `<name> (copy)`, numbered if that is taken. */
export async function duplicateDeck(db: Db, id: string, now = Date.now()): Promise<Deck> {
  const source = await getDeck(db, id);
  if (!source) throw new Error(`No deck with id ${id}`);
  const copy: Deck = {
    id: randomUUID(),
    name: duplicateDeckName(source.name, await deckNames(db)),
    setId: source.setId,
    slots: { ...source.slots },
    createdAt: now,
    updatedAt: now,
  };
  await insertDeck(db, copy);
  return copy;
}

export async function deleteDeck(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM decks WHERE id = ?', id);
}

/** Replaces every deck, as a backup import does. Run inside a transaction. */
export async function replaceAllDecks(db: Db, decks: readonly Deck[]): Promise<void> {
  await db.runAsync('DELETE FROM decks');
  for (const deck of decks) await insertDeck(db, deck);
}

/**
 * How many decks use a card from the set. With `keptCardIds`, only cards whose id is not in it
 * count, which is what an upgrade that drops those ids would leave missing.
 */
export async function countDecksUsingSet(
  db: Db,
  setId: string,
  keptCardIds?: ReadonlySet<string>,
): Promise<number> {
  const decks = await listDecks(db);
  return decks.filter((deck) =>
    SLOT_IDS.some((slot) => {
      const ref = deck.slots[slot];
      const parsed = ref ? parseCardRef(ref) : null;
      return parsed?.setId === setId && !keptCardIds?.has(parsed.cardId);
    }),
  ).length;
}

/** How many decks use cards of the installed set that this new version of it no longer has. */
export async function countDecksLosingCards(db: Db, incoming: SetManifest): Promise<number> {
  const kept = new Set(manifestCards(incoming).map((card) => card.id));
  return countDecksUsingSet(db, incoming.id, kept);
}
