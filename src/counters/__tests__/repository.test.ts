import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import { openTestDb, type TestDb } from '@/test/nodeSqlite';

import { resetCounters, stepLeader, stepSuit } from '../model';
import { loadCounters, saveCounters } from '../repository';

describe('counters repository', () => {
  let db: TestDb;

  beforeEach(async () => {
    db = openTestDb();
    await migrate(db, MIGRATIONS);
  });

  afterEach(() => db.close());

  it('reads fresh counters from an empty table', async () => {
    expect(await loadCounters(db)).toEqual(resetCounters());
  });

  it('round-trips a saved state', async () => {
    let state = stepLeader(resetCounters(), -8);
    state = stepSuit(state, 'spades', 'attack', 2);
    state = stepSuit(state, 'spades', 'defense', 1);
    state = stepSuit(state, 'clubs', 'defense', 3);
    await saveCounters(db, state);
    expect(await loadCounters(db)).toEqual(state);
  });

  it('loads suit values saved above 6 as 6', async () => {
    await saveCounters(db, resetCounters());
    await db.runAsync('UPDATE counters SET diamonds_attack = 8, diamonds_defense = 3 WHERE id = 1');
    const loaded = await loadCounters(db);
    expect(loaded.suits.diamonds).toEqual({ attack: 6, defense: 3 });
  });

  it('keeps a single row when saved twice', async () => {
    await saveCounters(db, stepLeader(resetCounters(), -1));
    const latest = stepLeader(resetCounters(), -5);
    await saveCounters(db, latest);
    const rows = await db.getAllAsync('SELECT id FROM counters');
    expect(rows).toHaveLength(1);
    expect(await loadCounters(db)).toEqual(latest);
  });
});
