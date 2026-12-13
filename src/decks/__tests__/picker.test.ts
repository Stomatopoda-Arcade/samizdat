import { writeSetRows } from '@/sets/repository';
import { SUITS } from '@/sets/schema';
import type { TestDb } from '@/test/nodeSqlite';
import { loadedSet, openMigratedDb } from '@/test/setDb';
import { ace, character } from '@/test/setFixtures';

import { listEligibleCards } from '../picker';
import { emptySlots } from '../slots';

const refs = (rows: { setId: string; cardId: string }[]) =>
  rows.map((r) => `${r.setId}/${r.cardId}`).sort();

describe('listEligibleCards', () => {
  let db: TestDb;

  beforeEach(async () => {
    db = await openMigratedDb();
    const install = (id: string, universe: string) =>
      db.withTransactionAsync(() =>
        writeSetRows(
          db,
          loadedSet({
            id,
            name: id,
            universe: { id: universe, name: universe },
            characters: SUITS.map((s) => ({ ...character(s), tags: [`${s}-tag`] })),
            aces: SUITS.map((s) => ace(s)),
          }),
          id,
          0,
        ),
      );
    await install('press.core', 'press');
    await install('radio.core', 'radio');
  });

  afterEach(() => db.close());

  it('offers only Characters of the slot suit, from the deck set', async () => {
    const rows = await listEligibleCards(db, 'press.core', emptySlots(), 'hearts');
    expect(refs(rows)).toEqual(['press.core/hearts-character-1']);
  });

  it('offers only Aces of the suit for an Ace slot', async () => {
    const rows = await listEligibleCards(db, 'radio.core', emptySlots(), 'aceClubs');
    expect(refs(rows)).toEqual(['radio.core/clubs-ace']);
  });

  it('offers Characters of every suit for the Leader', async () => {
    const rows = await listEligibleCards(db, 'press.core', emptySlots(), 'leader');
    expect(rows).toHaveLength(4);
    expect(new Set(rows.map((r) => r.suit))).toEqual(new Set(SUITS));
    expect(rows.every((r) => r.kind === 'character' && r.setId === 'press.core')).toBe(true);
  });

  it('offers nothing to a deck without a set, or whose set is not installed', async () => {
    expect(await listEligibleCards(db, null, emptySlots(), 'leader')).toEqual([]);
    expect(await listEligibleCards(db, 'gone.set', emptySlots(), 'leader')).toEqual([]);
  });

  it('does not offer a Character used in another slot, but frees it when swapped out', async () => {
    const slots = { ...emptySlots(), spades: 'press.core/spades-character-1' };
    const leaders = refs(await listEligibleCards(db, 'press.core', slots, 'leader'));
    expect(leaders).not.toContain('press.core/spades-character-1');
    expect(leaders).toHaveLength(3);

    // The slot's own card stays on offer for that slot.
    expect(refs(await listEligibleCards(db, 'press.core', slots, 'spades'))).toContain(
      'press.core/spades-character-1',
    );

    // Replacing the Leader offers the previous one again for its suit slot.
    const withLeader = { ...emptySlots(), leader: 'press.core/hearts-character-1' };
    expect(await listEligibleCards(db, 'press.core', withLeader, 'hearts')).toEqual([]);
    withLeader.leader = 'press.core/spades-character-1';
    expect(refs(await listEligibleCards(db, 'press.core', withLeader, 'hearts'))).toEqual([
      'press.core/hearts-character-1',
    ]);
  });

  it('searches by name or tag within the deck set', async () => {
    const byName = await listEligibleCards(db, 'press.core', emptySlots(), 'leader', {
      query: 'HEARTS char',
    });
    expect(refs(byName)).toEqual(['press.core/hearts-character-1']);
    const byTag = await listEligibleCards(db, 'radio.core', emptySlots(), 'leader', {
      query: 'clubs-tag',
    });
    expect(refs(byTag)).toEqual(['radio.core/clubs-character-1']);
    expect(
      await listEligibleCards(db, 'press.core', emptySlots(), 'leader', { query: 'nothing' }),
    ).toEqual([]);
  });
});
