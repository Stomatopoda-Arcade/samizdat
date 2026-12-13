import { exportBackup, importBackup } from '@/backup';
import { encryptBackup } from '@/backup/format';
import { identitySection } from '@/backup/sections';
import { DamagedBackupError } from '@/backup/errors';
import { createIdentity } from '@/identity/service';
import { writeSetRows } from '@/sets/repository';
import { SUITS } from '@/sets/schema';
import * as memory from '@/test/memorySecureStore';
import type { TestDb } from '@/test/nodeSqlite';
import { loadedSet, openMigratedDb } from '@/test/setDb';
import { character } from '@/test/setFixtures';

import { createDeck, getDeck, listDecks, updateSlot } from '../repository';
import { evaluateStoredDeck } from '../resolve';
import { ACE_SLOT, CHARACTER_SLOT, emptySlots, type DeckSlots } from '../slots';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

const FAST = { N: 2 ** 10, r: 8, p: 1 };
const PASS = 'correct horse battery staple';

async function installTestSet(db: TestDb) {
  const set = loadedSet({
    characters: SUITS.flatMap((suit) => [character(suit, 1), character(suit, 2)]),
  });
  await db.withTransactionAsync(() => writeSetRows(db, set, 'dir', 0));
}

async function buildCompleteDeck(db: TestDb, name: string) {
  const deck = await createDeck(db, name, 'test.set', 10);
  await updateSlot(db, deck.id, 'leader', 'test.set/spades-character-2', 11);
  for (const suit of SUITS) {
    await updateSlot(db, deck.id, CHARACTER_SLOT[suit], `test.set/${suit}-character-1`, 12);
    await updateSlot(db, deck.id, ACE_SLOT[suit], `test.set/${suit}-ace`, 13);
  }
  return (await getDeck(db, deck.id))!;
}

describe('decks backup section', () => {
  let db: TestDb;

  beforeEach(async () => {
    memory.reset();
    db = await openMigratedDb();
  });

  afterEach(() => db.close());

  async function onOtherDevice<T>(run: (other: TestDb) => Promise<T>): Promise<T> {
    const saved = new Map(memory.store);
    memory.store.clear();
    const other = await openMigratedDb();
    try {
      return await run(other);
    } finally {
      other.close();
      memory.store.clear();
      saved.forEach((v, k) => memory.store.set(k, v));
    }
  }

  it('restores decks, and cards not installed on the target show as missing', async () => {
    await createIdentity(db, 'Ada');
    await installTestSet(db);
    const complete = await buildCompleteDeck(db, 'Complete');
    const draft = await createDeck(db, 'Draft', 'test.set', 20);
    await updateSlot(db, draft.id, 'hearts', 'test.set/hearts-character-1', 21);
    expect((await evaluateStoredDeck(db, complete)).evaluation.complete).toBe(true);

    const file = await exportBackup(db, PASS, { scrypt: FAST });

    await onOtherDevice(async (other) => {
      await createDeck(other, 'Replaced', 'test.set');
      await importBackup(other, file, PASS);

      const restored = await listDecks(other);
      expect(restored).toEqual(await listDecks(db));
      expect(restored.map((d) => d.setId)).toEqual(['test.set', 'test.set']);

      // No sets on this device: every filled slot is missing, with its reference kept.
      const evaluated = await evaluateStoredDeck(
        other,
        restored.find((d) => d.id === complete.id)!,
      );
      expect(evaluated.evaluation.complete).toBe(false);
      expect(evaluated.evaluation.slots.leader).toMatchObject({
        status: 'missing',
        ref: 'test.set/spades-character-2',
      });

      // Installing the set resolves them again.
      await installTestSet(other);
      expect(
        (await evaluateStoredDeck(other, (await getDeck(other, complete.id))!)).evaluation.complete,
      ).toBe(true);
    });
  });

  it('gives decks from a backup made before decks had a set the set most cards come from', async () => {
    await createIdentity(db, 'Ada');
    const identity = await identitySection.exportData(db);
    const mixed = {
      ...emptySlots(),
      leader: 'other.set/a',
      spades: 'test.set/b',
      hearts: 'test.set/c',
    };
    const tied = { ...emptySlots(), leader: 'other.set/a', spades: 'test.set/b' };
    const old = (id: string, slots: DeckSlots) => ({
      id,
      name: id,
      slots,
      createdAt: 0,
      updatedAt: 0,
    });
    const decks = { decks: [old('Mixed', mixed), old('Tied', tied), old('Empty', emptySlots())] };
    const file = await encryptBackup({ identity, decks }, PASS, { scrypt: FAST });

    await importBackup(db, file, PASS);

    expect(await listDecks(db)).toEqual([
      { ...old('Empty', emptySlots()), setId: null },
      { ...old('Mixed', mixed), setId: 'test.set' },
      { ...old('Tied', tied), setId: 'other.set' },
    ]);
  });

  it('keeps an explicit null deck set', async () => {
    await createIdentity(db, 'Ada');
    const identity = await identitySection.exportData(db);
    const slots = { ...emptySlots(), leader: 'test.set/a' };
    const decks = {
      decks: [{ id: 'n', name: 'N', setId: null, slots, createdAt: 0, updatedAt: 0 }],
    };
    const file = await encryptBackup({ identity, decks }, PASS, { scrypt: FAST });

    await importBackup(db, file, PASS);

    expect((await getDeck(db, 'n'))?.setId).toBeNull();
  });

  it('keeps existing decks when the backup has no decks section', async () => {
    await createIdentity(db, 'Ada');
    const identity = await identitySection.exportData(db);
    const file = await encryptBackup({ identity }, PASS, { scrypt: FAST });
    const kept = await createDeck(db, 'Kept', 'test.set');

    await importBackup(db, file, PASS);
    expect(await listDecks(db)).toEqual([kept]);
  });

  it('refuses a damaged decks section and changes nothing', async () => {
    await createIdentity(db, 'Ada');
    const kept = await createDeck(db, 'Kept', 'test.set');
    const identity = await identitySection.exportData(db);
    const bad = [
      { decks: [{ id: 'x', name: '', slots: {}, createdAt: 0, updatedAt: 0 }] },
      {
        decks: [
          {
            id: 'x',
            name: 'Ok',
            slots: { ...emptySlots(), leader: 'not a ref' },
            createdAt: 0,
            updatedAt: 0,
          },
        ],
      },
      {
        decks: [
          {
            id: 'x',
            name: 'Ok',
            setId: 'Not A Set',
            slots: emptySlots(),
            createdAt: 0,
            updatedAt: 0,
          },
        ],
      },
    ];
    for (const decks of bad) {
      const file = await encryptBackup({ identity, decks }, PASS, { scrypt: FAST });
      await expect(importBackup(db, file, PASS)).rejects.toThrow(DamagedBackupError);
    }
    expect(await listDecks(db)).toEqual([kept]);
  });
});
