import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import { openTestDb, type TestDb } from '@/test/nodeSqlite';

import { resetCounters } from '../model';
import { loadCounters } from '../repository';
import { useCountersStore } from '../store';

const mockDb: { current: TestDb | null } = { current: null };
jest.mock('@/db', () => ({ getDb: async () => mockDb.current }));

describe('counters store', () => {
  beforeEach(async () => {
    mockDb.current = openTestDb();
    await migrate(mockDb.current, MIGRATIONS);
    useCountersStore.setState({ status: 'loading', counters: resetCounters(), error: null });
    await useCountersStore.getState().load();
  });

  afterEach(() => mockDb.current?.close());

  it('saves quick steps in order, ending with the last state', async () => {
    const store = useCountersStore.getState();
    store.stepLeader(-1);
    store.stepLeader(-1);
    store.stepSuit('hearts', 'attack', 1);
    store.stepSuit('hearts', 'defense', 1);
    store.stepLeader(-1);
    const shown = useCountersStore.getState().counters;
    expect(shown.leader).toBe(17);
    expect(shown.suits.hearts).toEqual({ attack: 1, defense: 2 });

    await useCountersStore.getState().flush();
    expect(await loadCounters(mockDb.current!)).toEqual(shown);
  });

  it('reset saves fresh counters', async () => {
    useCountersStore.getState().stepSuit('clubs', 'attack', 2);
    useCountersStore.getState().reset();
    await useCountersStore.getState().flush();
    expect(await loadCounters(mockDb.current!)).toEqual(resetCounters());
  });

  it('keeps the shown value and reports an error when a save fails', async () => {
    mockDb.current!.close();
    mockDb.current = {
      ...openTestDb(),
      runAsync: async () => {
        throw new Error('disk full');
      },
    } as unknown as TestDb;
    useCountersStore.getState().stepLeader(-3);
    await useCountersStore.getState().flush();
    const state = useCountersStore.getState();
    expect(state.counters.leader).toBe(17);
    expect(state.error).toMatch(/disk full/);
  });
});
