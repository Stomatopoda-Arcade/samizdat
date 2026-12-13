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
  renameDeck,
  updateSlot,
} from '../repository';
import { emptySlots } from '../slots';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

describe('deck repository', () => {
  let db: TestDb;

  beforeEach(async () => {
    db = await openMigratedDb();
  });

  afterEach(() => db.close());

  it('creates an empty deck with a trimmed name', async () => {
    const deck = await createDeck(db, '  Night Shift  ', 100);
    expect(deck).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      name: 'Night Shift',
      slots: emptySlots(),
      createdAt: 100,
      updatedAt: 100,
    });
    expect(await getDeck(db, deck.id)).toEqual(deck);
  });

  it('refuses invalid names', async () => {
    await expect(createDeck(db, '   ')).rejects.toThrow('A deck name is required.');
    await expect(createDeck(db, 'x'.repeat(41))).rejects.toThrow('at most 40 characters');
    const deck = await createDeck(db, 'Ok');
    await expect(renameDeck(db, deck.id, '')).rejects.toThrow('required');
  });

  it('creates untitled decks with distinct names', async () => {
    expect((await createUntitledDeck(db)).name).toBe('New deck');
    expect((await createUntitledDeck(db)).name).toBe('New deck 2');
  });

  it('returns null for an unknown deck', async () => {
    expect(await getDeck(db, 'nope')).toBeNull();
  });

  it('lists decks by name, case-insensitively', async () => {
    await createDeck(db, 'beta');
    await createDeck(db, 'Alpha');
    await createDeck(db, 'Gamma');
    expect((await listDecks(db)).map((d) => d.name)).toEqual(['Alpha', 'beta', 'Gamma']);
  });

  it('saves each slot change immediately and can clear it', async () => {
    const deck = await createDeck(db, 'D', 1);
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
    const deck = await createDeck(db, 'D');
    await expect(updateSlot(db, deck.id, 'leader', 'no-slash')).rejects.toThrow(
      'Not a card reference',
    );
    await expect(updateSlot(db, 'missing', 'leader', null)).rejects.toThrow('No deck');
    await expect(renameDeck(db, 'missing', 'Name')).rejects.toThrow('No deck');
  });

  it('renames a deck', async () => {
    const deck = await createDeck(db, 'Old', 1);
    await renameDeck(db, deck.id, ' New ', 2);
    expect(await getDeck(db, deck.id)).toMatchObject({ name: 'New', updatedAt: 2 });
  });

  it('duplicates a deck with the same slots and a distinguishable name', async () => {
    const deck = await createDeck(db, 'Press');
    await updateSlot(db, deck.id, 'spades', 'demo.core/typesetter');

    const copy = await duplicateDeck(db, deck.id, 50);
    expect(copy.id).not.toBe(deck.id);
    expect(copy.name).toBe('Press (copy)');
    expect(copy.slots).toEqual((await getDeck(db, deck.id))?.slots);
    expect(await getDeck(db, copy.id)).toEqual(copy);

    expect((await duplicateDeck(db, deck.id)).name).toBe('Press (copy 2)');
    await expect(duplicateDeck(db, 'missing')).rejects.toThrow('No deck');
  });

  it('deletes a deck', async () => {
    const keep = await createDeck(db, 'Keep');
    const gone = await createDeck(db, 'Gone');
    await deleteDeck(db, gone.id);
    expect(await getDeck(db, gone.id)).toBeNull();
    expect((await listDecks(db)).map((d) => d.id)).toEqual([keep.id]);
  });

  it('counts decks using a set, or only the cards an upgrade drops', async () => {
    const a = await createDeck(db, 'A');
    const b = await createDeck(db, 'B');
    await createDeck(db, 'C');
    await updateSlot(db, a.id, 'leader', 'press.core/one');
    await updateSlot(db, a.id, 'spades', 'press.core/two');
    await updateSlot(db, b.id, 'hearts', 'press.core/two');
    await updateSlot(db, b.id, 'clubs', 'other.set/one');

    expect(await countDecksUsingSet(db, 'press.core')).toBe(2);
    expect(await countDecksUsingSet(db, 'other.set')).toBe(1);
    expect(await countDecksUsingSet(db, 'unused')).toBe(0);
    expect(await countDecksUsingSet(db, 'press.core', new Set(['two']))).toBe(1);
    expect(await countDecksUsingSet(db, 'press.core', new Set(['one', 'two']))).toBe(0);
  });
});
