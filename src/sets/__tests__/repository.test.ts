import { loadedSet, openMigratedDb } from '@/test/setDb';
import { character } from '@/test/setFixtures';
import type { TestDb } from '@/test/nodeSqlite';

import {
  deleteSetRows,
  getAppState,
  getCard,
  getInstalledSet,
  getUniverse,
  listCards,
  listSets,
  listUniverses,
  referencedDirs,
  searchCards,
  setAppState,
  writeSetRows,
} from '../repository';
import { SUITS } from '../schema';

let db: TestDb;

beforeEach(async () => {
  db = await openMigratedDb();
});
afterEach(() => db.close());

const press = loadedSet({
  id: 'press.core',
  name: 'Core',
  authors: ['Ada'],
  universe: { id: 'press', name: 'The Press', description: 'Ink.' },
  frames: { hearts: 'frames/hearts.png' },
  characters: SUITS.map((s) => ({
    ...character(s),
    name: s === 'hearts' ? 'Ünderground Typesetter' : `${s} Courier`,
    tags: s === 'spades' ? ['Printer', 'Night'] : ['night'],
  })),
});
const tundra = loadedSet({
  id: 'tundra.base',
  name: 'Base',
  universe: { id: 'tundra', name: 'Tundra' },
  characters: SUITS.map((s) => ({ ...character(s), tags: ['NIGHT shift'] })),
});

async function install(set = press, dir = `${set.manifest.id}@x`, at = 1) {
  await db.withTransactionAsync(() => writeSetRows(db, set, dir, at));
}

describe('set repository', () => {
  it('lists universes with set counts', async () => {
    await install(press);
    await install(loadedSet({ id: 'press.extra', universe: { id: 'press', name: 'The Press' } }));
    await install(tundra);
    expect(await listUniverses(db)).toEqual([
      { id: 'press', name: 'The Press', description: null, setCount: 2 },
      { id: 'tundra', name: 'Tundra', description: null, setCount: 1 },
    ]);
  });

  it('takes universe metadata from the most recently installed set', async () => {
    await install(press, 'a', 1);
    expect((await getUniverse(db, 'press'))?.description).toBe('Ink.');
    await install(
      loadedSet({ id: 'press.extra', universe: { id: 'press', name: 'Renamed Press' } }),
      'b',
      2,
    );
    expect(await getUniverse(db, 'press')).toMatchObject({ name: 'Renamed Press', setCount: 2 });
    await db.withTransactionAsync(async () => {
      await deleteSetRows(db, 'press.extra');
    });
    expect(await getUniverse(db, 'press')).toMatchObject({
      name: 'The Press',
      description: 'Ink.',
    });
  });

  it('lists sets in a universe with authors and card counts', async () => {
    await install(press);
    expect(await listSets(db, 'press')).toEqual([
      {
        id: 'press.core',
        version: '1.0.0',
        name: 'Core',
        authors: ['Ada'],
        characterCount: 4,
        aceCount: 4,
      },
    ]);
  });

  it('gets an installed set and its cards in manifest order', async () => {
    await install(press, 'press.core@abc');
    const set = await getInstalledSet(db, 'press.core');
    expect(set).toMatchObject({ id: 'press.core', dir: 'press.core@abc', universeId: 'press' });
    expect(set?.manifest.name).toBe('Core');
    const cards = await listCards(db, 'press.core');
    expect(cards.map((c) => `${c.kind}:${c.suit}`)).toEqual([
      ...SUITS.map((s) => `character:${s}`),
      ...SUITS.map((s) => `ace:${s}`),
    ]);
    expect(cards[0]).toMatchObject({ baseAttack: 0, baseDefense: 1 });
  });

  it('resolves a card reference with its set, universe and frame', async () => {
    await install(press);
    expect(await getCard(db, 'press.core', 'hearts-character-1')).toMatchObject({
      setName: 'Core',
      universeName: 'The Press',
      frame: 'frames/hearts.png',
      card: { kind: 'character', name: 'Ünderground Typesetter' },
    });
    expect(await getCard(db, 'press.core', 'nope')).toBeNull();
  });

  it('keeps card references working across an upgrade', async () => {
    await install(press, 'a');
    await install(loadedSet({ ...press.manifest, version: '1.1.0', name: 'Core v2' }), 'b');
    expect(await getCard(db, 'press.core', 'spades-character-1')).toMatchObject({
      setName: 'Core v2',
    });
  });

  it('searches names and tags case-insensitively across universes', async () => {
    await install(press);
    await install(tundra);
    const night = await searchCards(db, 'Night');
    expect(new Set(night.map((r) => r.universeName))).toEqual(new Set(['The Press', 'Tundra']));
    expect(night[0]).toEqual(
      expect.objectContaining({ kind: 'character', setName: expect.any(String) }),
    );
    expect((await searchCards(db, 'üNDERGROUND')).map((r) => r.cardId)).toEqual([
      'hearts-character-1',
    ]);
    expect((await searchCards(db, 'printer')).map((r) => r.cardId)).toEqual(['spades-character-1']);
    expect(await searchCards(db, 'zzz')).toEqual([]);
    expect(await searchCards(db, '   ')).toEqual([]);
  });

  it('treats LIKE wildcards in a query literally', async () => {
    await install(press);
    expect(await searchCards(db, '%')).toEqual([]);
    expect(await searchCards(db, '_')).toEqual([]);
  });

  it('removes a set and drops its universe when it was the last one', async () => {
    await install(press, 'press.core@x');
    await install(tundra, 'tundra.base@y');
    await db.withTransactionAsync(async () => {
      await deleteSetRows(db, 'press.core');
    });
    expect((await listUniverses(db)).map((u) => u.id)).toEqual(['tundra']);
    expect(await listCards(db, 'press.core')).toEqual([]);
    expect(await referencedDirs(db)).toEqual(new Set(['tundra.base@y']));
  });

  it('moves a set between universes on upgrade and drops the empty one', async () => {
    await install(press);
    await install(
      loadedSet({ ...press.manifest, version: '2.0.0', universe: tundra.manifest.universe }),
    );
    expect((await listUniverses(db)).map((u) => u.id)).toEqual(['tundra']);
  });

  it('stores app state flags', async () => {
    expect(await getAppState(db, 'k')).toBeNull();
    await setAppState(db, 'k', 'v1');
    await setAppState(db, 'k', 'v2');
    expect(await getAppState(db, 'k')).toBe('v2');
  });
});
