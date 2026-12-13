import type { Db } from '@/db';
import { SUITS } from '@/sets/schema';

import { resetCounters, type CounterState } from './model';

interface Row {
  leader: number;
  spades_attack: number;
  spades_defense: number;
  hearts_attack: number;
  hearts_defense: number;
  diamonds_attack: number;
  diamonds_defense: number;
  clubs_attack: number;
  clubs_defense: number;
}

const COLUMNS = ['leader', ...SUITS.flatMap((s) => [`${s}_attack`, `${s}_defense`])] as const;

/** The saved counters, or fresh counters when none have been saved. */
export async function loadCounters(db: Db): Promise<CounterState> {
  const row = await db.getFirstAsync<Row>(
    `SELECT ${COLUMNS.join(', ')} FROM counters WHERE id = 1`,
  );
  if (!row) return resetCounters();
  const state = resetCounters();
  state.leader = row.leader;
  for (const suit of SUITS) {
    state.suits[suit] = {
      attack: row[`${suit}_attack`],
      defense: row[`${suit}_defense`],
    };
  }
  return state;
}

/** Saves the counters to their single row. */
export async function saveCounters(db: Db, state: CounterState): Promise<void> {
  const values = [
    state.leader,
    ...SUITS.flatMap((s) => [state.suits[s].attack, state.suits[s].defense]),
  ];
  await db.runAsync(
    `INSERT INTO counters (id, ${COLUMNS.join(', ')})
     VALUES (1, ${COLUMNS.map(() => '?').join(', ')})
     ON CONFLICT(id) DO UPDATE SET ${COLUMNS.map((c) => `${c} = excluded.${c}`).join(', ')}`,
    ...values,
  );
}
