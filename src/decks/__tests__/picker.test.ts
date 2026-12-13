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

  it('offers only Characters of the slot suit', async () => {
    const rows = await listEligibleCards(db, emptySlots(), 'hearts');
    expect(refs(rows)).toEqual(['press.core/hearts-character-1', 'radio.core/hearts-character-1']);
  });

  it('offers only Aces of the suit for an Ace slot', async () => {
    const rows = await listEligibleCards(db, emptySlots(), 'aceClubs');
    expect(refs(rows)).toEqual(['press.core/clubs-ace', 'radio.core/clubs-ace']);
  });

  it('offers Characters of every suit for the Leader', async () => {
    const rows = await listEligibleCards(db, emptySlots(), 'leader');
    expect(rows).toHaveLength(8);
    expect(new Set(rows.map((r) => r.suit))).toEqual(new Set(SUITS));
    expect(rows.every((r) => r.kind === 'character')).toBe(true);
  });

  it('does not offer a Character used in another slot, but frees it when swapped out', async () => {
    const slots = { ...emptySlots(), spades: 'press.core/spades-character-1' };
    let leaders = refs(await listEligibleCards(db, slots, 'leader'));
    expect(leaders).not.toContain('press.core/spades-character-1');
    expect(leaders).toHaveLength(7);

    // The slot's own card stays on offer for that slot.
    expect(refs(await listEligibleCards(db, slots, 'spades'))).toContain(
      'press.core/spades-character-1',
    );

    // Replacing the Leader offers the previous one again for its suit slot.
    const withLeader = { ...emptySlots(), leader: 'radio.core/hearts-character-1' };
    expect(refs(await listEligibleCards(db, withLeader, 'hearts'))).toEqual([
      'press.core/hearts-character-1',
    ]);
    withLeader.leader = 'radio.core/spades-character-1';
    leaders = refs(await listEligibleCards(db, withLeader, 'hearts'));
    expect(leaders).toEqual(['press.core/hearts-character-1', 'radio.core/hearts-character-1']);
  });

  it('filters by universe and set', async () => {
    expect(
      refs(await listEligibleCards(db, emptySlots(), 'hearts', { universeId: 'radio' })),
    ).toEqual(['radio.core/hearts-character-1']);
    expect(
      refs(await listEligibleCards(db, emptySlots(), 'leader', { setId: 'press.core' })),
    ).toHaveLength(4);
  });

  it('searches by name or tag', async () => {
    const byName = await listEligibleCards(db, emptySlots(), 'leader', { query: 'HEARTS char' });
    expect(refs(byName)).toEqual([
      'press.core/hearts-character-1',
      'radio.core/hearts-character-1',
    ]);
    const byTag = await listEligibleCards(db, emptySlots(), 'leader', { query: 'clubs-tag' });
    expect(refs(byTag)).toEqual(['press.core/clubs-character-1', 'radio.core/clubs-character-1']);
    expect(await listEligibleCards(db, emptySlots(), 'leader', { query: 'nothing' })).toEqual([]);
  });
});
