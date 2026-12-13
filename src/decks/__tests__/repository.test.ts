import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';

import {
  countDecksUsingSet,
  createDeck,
  createUntitledDeck,
  deleteDeck,
  duplicateDeck,
  getDeck,
  listDecks,
  insertDeck,
  renameDeck,
  setDeckSet,
  updateSlot,
} from '../repository';
import { emptySlots } from '../slots';

const SET = 'demo.core';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

describe('deck repository', () => {
  let db: TestDb;

  beforeEach(async () => {
    db = await openMigratedDb();
  });

  afterEach(() => db.close());

  it('creates an empty deck with a trimmed name', async () => {
    const deck = await createDeck(db, '  Night Shift  ', SET, 100);
    expect(deck).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      name: 'Night Shift',
      setId: SET,
      slots: emptySlots(),
      createdAt: 100,
      updatedAt: 100,
    });
    expect(await getDeck(db, deck.id)).toEqual(deck);
  });

  it('refuses invalid names', async () => {
    await expect(createDeck(db, '   ', SET)).rejects.toThrow('A deck name is required.');
    await expect(createDeck(db, 'x'.repeat(41), SET)).rejects.toThrow('at most 40 characters');
    const deck = await createDeck(db, 'Ok', SET);
    await expect(renameDeck(db, deck.id, '')).rejects.toThrow('required');
  });

  it('refuses an invalid set id', async () => {
    await expect(createDeck(db, 'D', 'Not A Set')).rejects.toThrow('Not a set id');
    await expect(createUntitledDeck(db, '')).rejects.toThrow('Not a set id');
  });

  it('creates untitled decks with distinct names', async () => {
    expect((await createUntitledDeck(db, SET)).name).toBe('New deck');
    expect((await createUntitledDeck(db, SET)).name).toBe('New deck 2');
  });

  it('returns null for an unknown deck', async () => {
    expect(await getDeck(db, 'nope')).toBeNull();
  });

  it('lists decks by name, case-insensitively', async () => {
    await createDeck(db, 'beta', SET);
    await createDeck(db, 'Alpha', SET);
    await createDeck(db, 'Gamma', SET);
    expect((await listDecks(db)).map((d) => d.name)).toEqual(['Alpha', 'beta', 'Gamma']);
  });

  it('saves each slot change immediately and can clear it', async () => {
    const deck = await createDeck(db, 'D', SET, 1);
    await updateSlot(db, deck.id, 'leader', 'demo.core/typesetter', 2);
    await updateSlot(db, deck.id, 'aceClubs', 'demo.core/raid', 3);
    let saved = await getDeck(db, deck.id);
    expect(saved?.slots.leader).toBe('demo.core/typesetter');
    expect(saved?.slots.aceClubs).toBe('demo.core/raid');
    expect(saved?.updatedAt).toBe(3);

    await updateSlot(db, deck.id, 'leader', null, 4);
    saved = await getDeck(db, deck.id);
    expect(saved?.slots.leader).toBeNull();
    expect(saved?.createdAt).toBe(1);
  });

  it('refuses malformed references and unknown decks', async () => {
    const deck = await createDeck(db, 'D', SET);
    await expect(updateSlot(db, deck.id, 'leader', 'no-slash')).rejects.toThrow(
      'Not a card reference',
    );
    await expect(updateSlot(db, 'missing', 'leader', null)).rejects.toThrow('No deck');
    await expect(updateSlot(db, 'missing', 'leader', 'demo.core/a')).rejects.toThrow('No deck');
    await expect(renameDeck(db, 'missing', 'Name')).rejects.toThrow('No deck');
  });

  it('refuses a card from another set and leaves the slot unchanged', async () => {
    const deck = await createDeck(db, 'D', SET, 1);
    await updateSlot(db, deck.id, 'clubs', 'demo.core/mole', 2);
    await expect(updateSlot(db, deck.id, 'clubs', 'demo.extra/mole', 3)).rejects.toThrow(
      "not from this deck's set",
    );
    expect(await getDeck(db, deck.id)).toMatchObject({
      slots: { clubs: 'demo.core/mole' },
      updatedAt: 2,
    });
  });

  it('takes no cards until a deck without a set is given one, but can always clear', async () => {
    const legacy = {
      id: 'legacy',
      name: 'Legacy',
      setId: null,
      slots: { ...emptySlots(), hearts: 'demo.extra/stray' },
      createdAt: 0,
      updatedAt: 0,
    };
    await insertDeck(db, legacy);
    await expect(updateSlot(db, 'legacy', 'leader', 'demo.core/a')).rejects.toThrow('Choose a set');
    await updateSlot(db, 'legacy', 'hearts', null, 5);
    expect((await getDeck(db, 'legacy'))?.slots.hearts).toBeNull();
  });

  it('changes a deck set and empties every slot', async () => {
    const deck = await createDeck(db, 'D', SET, 1);
    await updateSlot(db, deck.id, 'leader', 'demo.core/a', 2);
    await updateSlot(db, deck.id, 'aceClubs', 'demo.core/b', 3);

    await setDeckSet(db, deck.id, 'demo.extra', 9);

    expect(await getDeck(db, deck.id)).toEqual({
      ...deck,
      setId: 'demo.extra',
      slots: emptySlots(),
      updatedAt: 9,
    });
    await expect(setDeckSet(db, 'missing', 'demo.extra')).rejects.toThrow('No deck');
    await expect(setDeckSet(db, deck.id, 'Bad Set')).rejects.toThrow('Not a set id');
  });

  it('renames a deck', async () => {
    const deck = await createDeck(db, 'Old', SET, 1);
    await renameDeck(db, deck.id, ' New ', 2);
    expect(await getDeck(db, deck.id)).toMatchObject({ name: 'New', updatedAt: 2 });
  });

  it('duplicates a deck with the same slots and a distinguishable name', async () => {
    const deck = await createDeck(db, 'Press', SET);
    await updateSlot(db, deck.id, 'spades', 'demo.core/typesetter');

    const copy = await duplicateDeck(db, deck.id, 50);
    expect(copy.id).not.toBe(deck.id);
    expect(copy.name).toBe('Press (copy)');
    expect(copy.setId).toBe(SET);
    expect(copy.slots).toEqual((await getDeck(db, deck.id))?.slots);
    expect(await getDeck(db, copy.id)).toEqual(copy);

    expect((await duplicateDeck(db, deck.id)).name).toBe('Press (copy 2)');
    await expect(duplicateDeck(db, 'missing')).rejects.toThrow('No deck');
  });

  it('deletes a deck', async () => {
    const keep = await createDeck(db, 'Keep', SET);
    const gone = await createDeck(db, 'Gone', SET);
    await deleteDeck(db, gone.id);
    expect(await getDeck(db, gone.id)).toBeNull();
    expect((await listDecks(db)).map((d) => d.id)).toEqual([keep.id]);
  });

  it('counts decks using a set, or only the cards an upgrade drops', async () => {
    const a = await createDeck(db, 'A', 'press.core');
    await createDeck(db, 'C', SET);
    await updateSlot(db, a.id, 'leader', 'press.core/one');
    await updateSlot(db, a.id, 'spades', 'press.core/two');
    // A mixed-set deck saved before decks had a set.
    await insertDeck(db, {
      id: 'b',
      name: 'B',
      setId: 'press.core',
      slots: { ...emptySlots(), hearts: 'press.core/two', clubs: 'other.set/one' },
      createdAt: 0,
      updatedAt: 0,
    });

    expect(await countDecksUsingSet(db, 'press.core')).toBe(2);
    expect(await countDecksUsingSet(db, 'other.set')).toBe(1);
    expect(await countDecksUsingSet(db, 'unused')).toBe(0);
    expect(await countDecksUsingSet(db, 'press.core', new Set(['two']))).toBe(1);
    expect(await countDecksUsingSet(db, 'press.core', new Set(['one', 'two']))).toBe(0);
  });
});
